import { afterEach, describe, expect, it } from "vitest";
import { resolveOriginFromRequest } from "@/platform/http/origin";

// `getPublicOrigin()` uses `next/headers`, which only works inside a real
// Next.js request context, so it isn't unit-tested here (same reasoning as
// `proxy.ts` — see vitest.config.mts). `resolveOriginFromRequest()` takes a
// plain `Request`, so it's fully testable without that context.

const ENV_KEY = "NEXT_PUBLIC_SITE_URL";

describe("resolveOriginFromRequest", () => {
  afterEach(() => {
    delete process.env[ENV_KEY];
  });

  it("derives the origin from the request URL when no env override is set", () => {
    const request = new Request("http://localhost:3000/dashboard?x=1");
    expect(resolveOriginFromRequest(request)).toBe("http://localhost:3000");
  });

  it("prefers a configured NEXT_PUBLIC_SITE_URL over the request's own origin (deployed mode)", () => {
    process.env[ENV_KEY] = "https://deployed.example.com";
    const request = new Request("http://localhost:3000/");
    expect(resolveOriginFromRequest(request)).toBe("https://deployed.example.com");
  });

  it("strips a trailing slash from the configured origin", () => {
    process.env[ENV_KEY] = "https://deployed.example.com/";
    const request = new Request("http://localhost:3000/");
    expect(resolveOriginFromRequest(request)).toBe("https://deployed.example.com");
  });
});
