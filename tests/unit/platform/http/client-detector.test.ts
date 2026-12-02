import { describe, expect, it } from "vitest";
import {
  acceptQuality,
  detectPreferredRepresentation,
  isCurlUserAgent,
  parseAcceptHeader,
} from "@/platform/http/client-detector";

const CHROME_ACCEPT =
  "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8";

describe("parseAcceptHeader", () => {
  it("returns an empty array for a missing header", () => {
    expect(parseAcceptHeader(null)).toEqual([]);
    expect(parseAcceptHeader(undefined)).toEqual([]);
    expect(parseAcceptHeader("")).toEqual([]);
  });

  it("parses multiple media ranges with q-values", () => {
    const entries = parseAcceptHeader("text/html;q=0.9, text/plain;q=0.5, */*;q=0.1");
    expect(entries).toEqual([
      { type: "text", subtype: "html", q: 0.9 },
      { type: "text", subtype: "plain", q: 0.5 },
      { type: "*", subtype: "*", q: 0.1 },
    ]);
  });

  it("defaults q to 1 when absent", () => {
    expect(parseAcceptHeader("text/plain")).toEqual([{ type: "text", subtype: "plain", q: 1 }]);
  });

  it("ignores non-q parameters and malformed ranges", () => {
    expect(parseAcceptHeader("text/html;level=1;q=0.7, garbage, ,")).toEqual([
      { type: "text", subtype: "html", q: 0.7 },
    ]);
  });

  it("clamps out-of-range q values", () => {
    expect(parseAcceptHeader("text/plain;q=5")[0].q).toBe(1);
    expect(parseAcceptHeader("text/plain;q=-1")[0].q).toBe(0);
    expect(parseAcceptHeader("text/plain;q=not-a-number")[0].q).toBe(1);
  });
});

describe("acceptQuality", () => {
  it("treats a missing Accept header as fully acceptable", () => {
    expect(acceptQuality([], "text", "html")).toBe(1);
    expect(acceptQuality([], "text", "plain")).toBe(1);
  });

  it("matches exact type over wildcard", () => {
    const entries = parseAcceptHeader("text/plain;q=0.3, */*;q=0.9");
    expect(acceptQuality(entries, "text", "plain")).toBe(0.3);
    expect(acceptQuality(entries, "text", "html")).toBe(0.9);
  });

  it("returns 0 when the type is present in Accept but never matched", () => {
    const entries = parseAcceptHeader("application/json");
    expect(acceptQuality(entries, "text", "plain")).toBe(0);
  });

  it("respects an explicit q=0 exclusion", () => {
    const entries = parseAcceptHeader("text/plain;q=0");
    expect(acceptQuality(entries, "text", "plain")).toBe(0);
  });
});

describe("isCurlUserAgent", () => {
  it("matches standard curl user agents case-insensitively", () => {
    expect(isCurlUserAgent("curl/8.23.0")).toBe(true);
    expect(isCurlUserAgent("CURL/7.68.0")).toBe(true);
    expect(isCurlUserAgent("some-wrapper curl/8.1.0")).toBe(true);
  });

  it("does not match browsers or other tools", () => {
    expect(isCurlUserAgent("Mozilla/5.0 (Windows NT 10.0; Win64; x64)")).toBe(false);
    expect(isCurlUserAgent("PostmanRuntime/7.32.0")).toBe(false);
    expect(isCurlUserAgent(null)).toBe(false);
    expect(isCurlUserAgent(undefined)).toBe(false);
  });
});

describe("detectPreferredRepresentation", () => {
  it("serves terminal text for a plain curl request with no Accept header", () => {
    const result = detectPreferredRepresentation({ accept: null, userAgent: "curl/8.23.0" });
    expect(result.wantsTerminal).toBe(true);
  });

  it("serves terminal text for curl sending the default Accept: */*", () => {
    const result = detectPreferredRepresentation({ accept: "*/*", userAgent: "curl/8.23.0" });
    expect(result.wantsTerminal).toBe(true);
  });

  it("does NOT treat a bare Accept: */* as curl on its own", () => {
    const result = detectPreferredRepresentation({
      accept: "*/*",
      userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)",
    });
    expect(result.wantsTerminal).toBe(false);
  });

  it("serves HTML to a normal browser request even with a typical Chrome Accept header", () => {
    const result = detectPreferredRepresentation({
      accept: CHROME_ACCEPT,
      userAgent:
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0 Safari/537.36",
    });
    expect(result.wantsTerminal).toBe(false);
  });

  it("serves terminal text when Accept explicitly prefers text/plain, even without a curl UA", () => {
    const result = detectPreferredRepresentation({
      accept: "text/plain",
      userAgent: "Mozilla/5.0",
    });
    expect(result.wantsTerminal).toBe(true);
  });

  it("serves HTML when Accept explicitly prefers text/html, even with a curl UA", () => {
    const result = detectPreferredRepresentation({
      accept: "text/html",
      userAgent: "curl/8.23.0",
    });
    expect(result.wantsTerminal).toBe(false);
  });

  it("respects an explicit q=0 exclusion of text/plain even for curl", () => {
    const result = detectPreferredRepresentation({
      accept: "text/plain;q=0",
      userAgent: "curl/8.23.0",
    });
    expect(result.wantsTerminal).toBe(false);
  });

  it("falls back to HTML when neither representation is explicitly acceptable", () => {
    const result = detectPreferredRepresentation({
      accept: "application/json",
      userAgent: "curl/8.23.0",
    });
    expect(result.wantsTerminal).toBe(false);
  });

  it("defaults to HTML with no Accept header and a non-curl UA", () => {
    const result = detectPreferredRepresentation({
      accept: null,
      userAgent: "PostmanRuntime/7.32.0",
    });
    expect(result.wantsTerminal).toBe(false);
  });
});
