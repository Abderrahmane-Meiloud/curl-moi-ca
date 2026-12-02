import { buildTerminalHeaders, TERMINAL_NOT_FOUND_BODY } from "@/platform/http/terminal-response";
import { resolveOriginFromRequest } from "@/platform/http/origin";
import { resolveContentTerminalText } from "@/modules/content/terminal/registry";

/**
 * Internal route handler that produces the plain-text (terminal)
 * representation of an allowlisted public page. It is only ever reached
 * via an internal rewrite from `proxy.ts`, which preserves the original
 * public URL — curl never sees `/terminal-response/...` in practice.
 * Visiting it directly also works (it is not a security boundary), which
 * is intentional: it serves the same public demo content either way.
 *
 * This file is intentionally thin: response-shaping is generic
 * (`platform/http/terminal-response.ts`) and renderer dispatch is
 * feature-owned (`modules/content/terminal/registry.ts`) — this file just
 * wires the two together for the Next.js route convention, including
 * forwarding the query string (`?q=`/`?category=` for `/explore`,
 * `?color=never` to disable ANSI color) to the same application service
 * the web page uses, and resolving the real public origin for copyable
 * commands (never a hardcoded `localhost`).
 */

async function resolveResponseBody(
  pathSegments: string[] | undefined,
  searchParams: URLSearchParams,
  origin: string
): Promise<{ status: number; body: string }> {
  const key = (pathSegments ?? []).join("/");
  const colors = searchParams.get("color") !== "never";
  const body = await resolveContentTerminalText(key, searchParams, { origin, colors });
  if (body === null) {
    return { status: 404, body: TERMINAL_NOT_FOUND_BODY };
  }
  return { status: 200, body };
}

type RouteContext = { params: Promise<{ path?: string[] }> };

export async function GET(request: Request, { params }: RouteContext): Promise<Response> {
  const { path } = await params;
  const { searchParams } = new URL(request.url);
  const origin = resolveOriginFromRequest(request);
  const { status, body } = await resolveResponseBody(path, searchParams, origin);
  return new Response(body, { status, headers: buildTerminalHeaders() });
}

export async function HEAD(request: Request, { params }: RouteContext): Promise<Response> {
  const { path } = await params;
  const { searchParams } = new URL(request.url);
  const origin = resolveOriginFromRequest(request);
  const { status } = await resolveResponseBody(path, searchParams, origin);
  return new Response(null, { status, headers: buildTerminalHeaders() });
}
