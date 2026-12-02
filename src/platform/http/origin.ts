import { headers } from "next/headers";

/**
 * Resolves the public origin used in copyable commands shown to users.
 *
 * Trust order:
 *  1. Deployment configuration — `SITE_URL` (read at runtime) or
 *     `NEXT_PUBLIC_SITE_URL` (inlined at build time by Next). Preferred
 *     whenever it is a valid http(s) origin; an invalid value is ignored.
 *  2. The request's own origin, built from `Host` plus
 *     `X-Forwarded-Proto`, each validated; anything malformed or not
 *     http/https is discarded.
 *  3. `http://localhost:3000`.
 *
 * Forwarded headers are client-controllable unless a trusted proxy
 * overwrites them, so they can only ever select between http and https, and
 * the host must be a plain `host[:port]` — never a URL, path or userinfo.
 */

export const FALLBACK_ORIGIN = "http://localhost:3000";

/** Returns the normalized origin (`scheme://host[:port]`) if `value` is a plain http(s) origin, else null. */
export function parseHttpOrigin(value: string | null | undefined): string | null {
  const trimmed = value?.trim().replace(/\/+$/, "");
  if (!trimmed) return null;
  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    return null;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return null;
  if (!url.hostname || url.username || url.password) return null;
  if (url.pathname !== "/" || url.search || url.hash) return null;
  return url.origin;
}

const HOST_PATTERN = /^(?:[A-Za-z0-9](?:[A-Za-z0-9.-]*[A-Za-z0-9])?|\[[0-9A-Fa-f:.]+\])(?::\d{1,5})?$/;

/** Builds an origin from forwarded/Host headers, or returns null when they are missing or unsafe. */
export function originFromHeaders(
  host: string | null | undefined,
  forwardedProto: string | null | undefined
): string | null {
  const hostValue = host?.trim();
  if (!hostValue || !HOST_PATTERN.test(hostValue)) return null;
  const proto = forwardedProto?.split(",")[0]?.trim().toLowerCase() || "http";
  if (proto !== "http" && proto !== "https") return null;
  return parseHttpOrigin(`${proto}://${hostValue}`);
}

function configuredOrigin(): string | null {
  return parseHttpOrigin(process.env.SITE_URL) ?? parseHttpOrigin(process.env.NEXT_PUBLIC_SITE_URL);
}

/** For Route Handlers, which already hold the real `Request`. */
export function resolveOriginFromRequest(request: Request): string {
  return configuredOrigin() ?? parseHttpOrigin(new URL(request.url).origin) ?? FALLBACK_ORIGIN;
}

/** For Server Components, which only have `next/headers`. */
export async function getPublicOrigin(): Promise<string> {
  const list = await headers();
  return (
    configuredOrigin() ??
    originFromHeaders(list.get("host"), list.get("x-forwarded-proto")) ??
    FALLBACK_ORIGIN
  );
}
