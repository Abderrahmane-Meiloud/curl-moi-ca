import { describe, expect, it } from "vitest";
import {
  isStaticAssetPath,
  isTerminalPath,
  matchRoutePattern,
  toTerminalRewritePath,
} from "@/platform/http/terminal-routes";

const PATTERNS = ["/", "/help", "/dashboard", "/explore", "/explore/[id]", "/playground"];

describe("matchRoutePattern", () => {
  it("matches exact patterns only", () => {
    expect(matchRoutePattern("/help", "/help")).toEqual({});
    expect(matchRoutePattern("/help", "/help/extra")).toBeNull();
    expect(matchRoutePattern("/help", "/HELP")).toBeNull(); // case-sensitive, by design
    expect(matchRoutePattern("/help", "/helpx")).toBeNull(); // no prefix matching
  });

  it("captures exactly one non-empty segment for [param]", () => {
    expect(matchRoutePattern("/explore/[id]", "/explore/negotiation")).toEqual({ id: "negotiation" });
    expect(matchRoutePattern("/explore/[id]", "/explore/")).toBeNull();
    expect(matchRoutePattern("/explore/[id]", "/explore/a/b")).toBeNull();
    expect(matchRoutePattern("/explore/[id]", "/explore")).toBeNull();
  });

  it("treats regex metacharacters in a pattern literally", () => {
    expect(matchRoutePattern("/a.b", "/a.b")).toEqual({});
    expect(matchRoutePattern("/a.b", "/axb")).toBeNull();
  });
});

describe("isTerminalPath", () => {
  it("recognizes every pattern, including the dynamic family", () => {
    for (const path of ["/", "/help", "/dashboard", "/explore", "/playground", "/explore/some-id-123"]) {
      expect(isTerminalPath(path, PATTERNS)).toBe(true);
    }
  });

  it("rejects anything not in the given patterns", () => {
    for (const path of ["/help/extra", "/does-not-exist", "", "/dashboards", "/explore/", "/explore/a/b"]) {
      expect(isTerminalPath(path, PATTERNS)).toBe(false);
    }
  });
});

describe("isStaticAssetPath", () => {
  it("flags paths whose last segment has a file extension", () => {
    for (const path of ["/icon.png", "/favicon.ico", "/robots.txt", "/a/b/site.webmanifest"]) {
      expect(isStaticAssetPath(path)).toBe(true);
    }
  });

  it("does not flag page-like paths", () => {
    for (const path of ["/", "/help", "/nope", "/explore/negotiation", "/v1.2/page"]) {
      expect(isStaticAssetPath(path)).toBe(false);
    }
  });
});

describe("toTerminalRewritePath", () => {
  it("maps the root path to the bare internal route", () => {
    expect(toTerminalRewritePath("/")).toBe("/terminal-response");
  });

  it("maps nested paths (known or unknown) to their internal sub-route", () => {
    expect(toTerminalRewritePath("/help")).toBe("/terminal-response/help");
    expect(toTerminalRewritePath("/explore/negotiation")).toBe("/terminal-response/explore/negotiation");
    expect(toTerminalRewritePath("/nope")).toBe("/terminal-response/nope");
  });
});
