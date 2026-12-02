import { describe, expect, it } from "vitest";
import { buildTerminalHeaders, TERMINAL_NOT_FOUND_BODY } from "@/platform/http/terminal-response";

describe("buildTerminalHeaders", () => {
  it("sets the required Content-Type, Cache-Control and Vary headers", () => {
    const headers = buildTerminalHeaders();
    expect(headers.get("content-type")).toBe("text/plain; charset=utf-8");
    expect(headers.get("cache-control")).toBe("no-store");
    expect(headers.get("vary")).toBe("Accept, User-Agent");
  });

  it("returns a fresh Headers instance on every call", () => {
    const a = buildTerminalHeaders();
    const b = buildTerminalHeaders();
    a.set("content-type", "mutated");
    expect(b.get("content-type")).toBe("text/plain; charset=utf-8");
  });
});

describe("TERMINAL_NOT_FOUND_BODY", () => {
  it("is plain text with no HTML tags", () => {
    expect(TERMINAL_NOT_FOUND_BODY).not.toMatch(/<[a-zA-Z!/][^>]*>/);
    expect(TERMINAL_NOT_FOUND_BODY).toContain("404");
  });
});
