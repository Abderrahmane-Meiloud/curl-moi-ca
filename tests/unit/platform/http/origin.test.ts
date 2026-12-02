import { afterEach, describe, expect, it } from "vitest";
import {
  FALLBACK_ORIGIN,
  originFromHeaders,
  parseHttpOrigin,
  resolveOriginFromRequest,
} from "@/platform/http/origin";

// `getPublicOrigin()` needs a real Next.js request context (`next/headers`),
// so it is covered through its pure core, `originFromHeaders()`, plus the
// real-server forged-header check in tests/integration/verify-http.mjs.

afterEach(() => {
  delete process.env.SITE_URL;
  delete process.env.NEXT_PUBLIC_SITE_URL;
});

describe("parseHttpOrigin", () => {
  it("accepts plain http(s) origins and strips trailing slashes", () => {
    expect(parseHttpOrigin("https://deployed.example.com/")).toBe("https://deployed.example.com");
    expect(parseHttpOrigin("http://localhost:3000")).toBe("http://localhost:3000");
    expect(parseHttpOrigin("  https://a.example  ")).toBe("https://a.example");
  });

  it("rejects non-http(s) schemes, userinfo, paths, queries and garbage", () => {
    for (const bad of [
      "javascript://x",
      "ftp://x.example",
      "file:///etc/passwd",
      "https://user:pw@x.example",
      "https://x.example/path",
      "https://x.example/?a=1",
      "https://x.example/#h",
      "not a url",
      "",
      "   ",
    ]) {
      expect(parseHttpOrigin(bad), bad).toBeNull();
    }
    expect(parseHttpOrigin(undefined)).toBeNull();
    expect(parseHttpOrigin(null)).toBeNull();
  });
});

describe("originFromHeaders (forged-header regression)", () => {
  it("builds http://host by default and honors a valid forwarded proto", () => {
    expect(originFromHeaders("localhost:3000", null)).toBe("http://localhost:3000");
    expect(originFromHeaders("example.com", "https")).toBe("https://example.com");
    expect(originFromHeaders("example.com", "HTTPS, http")).toBe("https://example.com");
  });

  it("rejects a forged non-http(s) X-Forwarded-Proto (the audit's javascript:// payload)", () => {
    expect(originFromHeaders("127.0.0.1:3917", "javascript")).toBeNull();
    expect(originFromHeaders("127.0.0.1:3917", "ftp")).toBeNull();
    expect(originFromHeaders("127.0.0.1:3917", "https://evil.example/")).toBeNull();
  });

  it("rejects hosts that are not plain host[:port]", () => {
    for (const bad of [
      'evil"><x',
      "evil.example/path",
      "user@evil.example",
      "evil.example:99999999",
      "a b",
      "evil.example\r\nX-Injected: 1",
      "",
    ]) {
      expect(originFromHeaders(bad, "https"), bad).toBeNull();
    }
    expect(originFromHeaders(null, "https")).toBeNull();
  });

  it("accepts bracketed IPv6 hosts", () => {
    expect(originFromHeaders("[::1]:3000", "http")).toBe("http://[::1]:3000");
  });
});

describe("resolveOriginFromRequest", () => {
  it("derives the origin from the request URL when nothing is configured", () => {
    expect(resolveOriginFromRequest(new Request("http://localhost:3000/dashboard?x=1"))).toBe("http://localhost:3000");
  });

  it("prefers a configured NEXT_PUBLIC_SITE_URL, stripping the trailing slash", () => {
    process.env.NEXT_PUBLIC_SITE_URL = "https://deployed.example.com/";
    expect(resolveOriginFromRequest(new Request("http://localhost:3000/"))).toBe("https://deployed.example.com");
  });

  it("prefers runtime SITE_URL over NEXT_PUBLIC_SITE_URL", () => {
    process.env.SITE_URL = "https://runtime.example.com";
    process.env.NEXT_PUBLIC_SITE_URL = "https://build.example.com";
    expect(resolveOriginFromRequest(new Request("http://localhost:3000/"))).toBe("https://runtime.example.com");
  });

  it("safely ignores an invalid configured origin and falls back to the request", () => {
    process.env.SITE_URL = "javascript://x";
    expect(resolveOriginFromRequest(new Request("http://localhost:3000/"))).toBe("http://localhost:3000");
  });

  it("exposes a safe constant fallback", () => {
    expect(parseHttpOrigin(FALLBACK_ORIGIN)).toBe(FALLBACK_ORIGIN);
  });
});
