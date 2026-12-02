import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { shouldServeTerminal } from "@/platform/http/client-detector";
import { isTerminalPath, toTerminalRewritePath } from "@/platform/http/terminal-routes";

/**
 * Thin Next.js Proxy adapter. All actual logic (negotiation, which paths
 * have a terminal representation) lives in `platform/http/*`, which this
 * file just calls — no data fetching or business logic here.
 *
 * Only `isTerminalPath()` paths are ever rewritten; everything else
 * (assets, `_next/*`, APIs, the internal `/terminal-response/*` route
 * itself, and any path not in `TERMINAL_PATHS`) is left completely
 * untouched by returning `NextResponse.next()`. The `matcher` below also
 * only targets those same literal paths, so the proxy never runs on
 * anything else in the first place — belt and suspenders against
 * accidentally touching framework internals or creating a rewrite loop.
 */
export function proxy(request: NextRequest) {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return NextResponse.next();
  }

  const { pathname } = request.nextUrl;
  if (!isTerminalPath(pathname)) {
    return NextResponse.next();
  }

  if (!shouldServeTerminal(request.headers)) {
    // Browser (HTML) path: let the page render normally, forcing no-store so
    // no shared/browser cache can ever serve a stale or mismatched
    // representation. Note: Next.js's own App Router rendering pipeline sets
    // its own `Vary` header for this path (observed to include its RSC
    // routing tokens and `Accept-Encoding`) and overwrites whatever value is
    // set here, so it is not set from proxy for this branch — see
    // docs/DECISIONS.md for the empirical finding and why `Cache-Control:
    // no-store` alone is sufficient to prevent cache contamination here.
    const response = NextResponse.next();
    response.headers.set("Cache-Control", "no-store");
    return response;
  }

  const rewrittenUrl = request.nextUrl.clone();
  rewrittenUrl.pathname = toTerminalRewritePath(pathname);
  // `.clone()` preserves the original query string, so it is forwarded as-is.
  // The terminal-response route handler sets its own Content-Type, Vary and
  // Cache-Control headers, so nothing further is needed here.
  return NextResponse.rewrite(rewrittenUrl);
}

// Next requires `matcher` to be a statically-analyzable array literal, so it
// cannot be computed from `TERMINAL_PATHS` here — kept in sync by
// tests/unit/architecture.test.ts instead. See platform/http/terminal-routes.ts.
export const config = {
  matcher: ["/", "/help", "/dashboard", "/explore", "/explore/:id", "/playground"],
};
