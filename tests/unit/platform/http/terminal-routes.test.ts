import { describe, expect, it } from "vitest";
import { isTerminalPath, TERMINAL_PATHS, toTerminalRewritePath } from "@/platform/http/terminal-routes";

describe("TERMINAL_PATHS / isTerminalPath", () => {
  it("includes exactly the allowlisted public paths, including the one dynamic pattern", () => {
    expect(TERMINAL_PATHS).toEqual(["/", "/help", "/dashboard", "/explore", "/explore/:id", "/playground"]);
  });

  it("recognizes allowlisted exact paths", () => {
    expect(isTerminalPath("/")).toBe(true);
    expect(isTerminalPath("/help")).toBe(true);
    expect(isTerminalPath("/dashboard")).toBe(true);
    expect(isTerminalPath("/explore")).toBe(true);
    expect(isTerminalPath("/playground")).toBe(true);
  });

  it("recognizes the dynamic /explore/<id> family with exactly one segment", () => {
    expect(isTerminalPath("/explore/negotiation")).toBe(true);
    expect(isTerminalPath("/explore/some-id-123")).toBe(true);
  });

  it("rejects /explore/<id> variants with more or fewer segments", () => {
    expect(isTerminalPath("/explore/")).toBe(false);
    expect(isTerminalPath("/explore/a/b")).toBe(false);
  });

  it("rejects anything not explicitly allowlisted", () => {
    expect(isTerminalPath("/help/extra")).toBe(false);
    expect(isTerminalPath("/does-not-exist")).toBe(false);
    expect(isTerminalPath("")).toBe(false);
    expect(isTerminalPath("/HELP")).toBe(false); // case-sensitive, by design
    expect(isTerminalPath("/dashboards")).toBe(false); // no prefix matching
  });
});

describe("toTerminalRewritePath", () => {
  it("maps the root path to the bare internal route", () => {
    expect(toTerminalRewritePath("/")).toBe("/terminal-response");
  });

  it("maps a nested allowlisted path to its internal sub-route", () => {
    expect(toTerminalRewritePath("/help")).toBe("/terminal-response/help");
    expect(toTerminalRewritePath("/dashboard")).toBe("/terminal-response/dashboard");
  });

  it("maps a dynamic /explore/<id> path to its internal sub-route, preserving the id", () => {
    expect(toTerminalRewritePath("/explore/negotiation")).toBe("/terminal-response/explore/negotiation");
  });
});
