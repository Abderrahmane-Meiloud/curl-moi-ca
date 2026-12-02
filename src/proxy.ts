import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { shouldServeTerminal } from "@/platform/http/client-detector";
import {
  isStaticAssetPath,
  isTerminalPath,
  toTerminalRewritePath,
} from "@/platform/http/terminal-routes";
import { CONTENT_ROUTES } from "@/modules/content/routes";

const TERMINAL_PATTERNS = CONTENT_ROUTES.map((route) => route.path);

/**
 * Thin Next.js Proxy adapter. All actual logic (negotiation, route
 * matching) lives in `platform/http/*` and the route catalog; no data
 * fetching or business logic here.
 *
 * For GET/HEAD requests only:
 *  - Catalog route + browser: render normally, forced `no-store`.
 *  - Catalog route + curl: internal rewrite to the terminal handler.
 *  - Any other path + curl (unknown route): rewrite to the same handler,
 *    which answers with a genuine text/plain 404 — curl never gets HTML.
 *    Static-asset-looking paths (`/icon.png`, `/favicon.ico`) are exempt
 *    and keep the framework's own behavior.
 *  - Any other path + browser: untouched (normal HTML 404 page).
 *
 * `/_next/*` and the internal `/terminal-response/*` handler are excluded
 * by the matcher, so framework internals can never be rewritten or loop.
 */
export function proxy(request: NextRequest) {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return NextResponse.next();
  }

  const { pathname } = request.nextUrl;
  const knownRoute = isTerminalPath(pathname, TERMINAL_PATTERNS);

  if (!knownRoute && isStaticAssetPath(pathname)) {
    return NextResponse.next();
  }

  if (!shouldServeTerminal(request.headers)) {
    if (!knownRoute) return NextResponse.next(); // normal browser 404 behavior
    // Browser (HTML) path: force no-store so no shared/browser cache can ever
    // serve a mismatched representation. Next sets its own `Vary` for this
    // path and overwrites anything set here — see docs/DECISIONS.md.
    const response = NextResponse.next();
    response.headers.set("Cache-Control", "no-store");
    return response;
  }

  const rewrittenUrl = request.nextUrl.clone();
  rewrittenUrl.pathname = toTerminalRewritePath(pathname);
  // `.clone()` preserves the query string. The terminal-response route
  // handler sets its own Content-Type, Vary and Cache-Control headers.
  return NextResponse.rewrite(rewrittenUrl);
}

// Next requires `matcher` to be a statically-analyzable literal. It is
// deliberately broad (everything except framework internals); which paths
// are actually rewritten is decided in `proxy()` from the route catalog.
export const config = {
  matcher: ["/((?!_next/|terminal-response).*)"],
};
