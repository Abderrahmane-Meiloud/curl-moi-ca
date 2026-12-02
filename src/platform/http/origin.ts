import { headers } from "next/headers";

/**
 * Resolves the public origin to use in copyable commands shown to users.
 * Prefers an explicitly configured deployment origin (`NEXT_PUBLIC_SITE_URL`)
 * over the incoming request's own Host header, so copyable curl commands
 * are correct when deployed behind a reverse proxy/CDN, not just locally.
 */
function preferConfiguredOrigin(fallback: string): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  return configured ? configured.replace(/\/+$/, "") : fallback;
}

/** For Route Handlers, which already hold the real `Request`. */
export function resolveOriginFromRequest(request: Request): string {
  return preferConfiguredOrigin(new URL(request.url).origin);
}

/** For Server Components, which only have `next/headers`. */
export async function getPublicOrigin(): Promise<string> {
  const list = await headers();
  const proto = list.get("x-forwarded-proto") ?? "http";
  const host = list.get("host") ?? "localhost:3000";
  return preferConfiguredOrigin(`${proto}://${host}`);
}
