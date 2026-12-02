import { describe, expect, it } from "vitest";
import stripAnsi from "strip-ansi";
import { PLAYGROUND_ROUTES } from "@/modules/content/routes";
import { resolveContentTerminalText } from "@/modules/content/terminal/registry";
import { renderPlaygroundText } from "@/modules/content/terminal/renderers/playground";
import { displayWidth } from "@/platform/terminal/text";

const ORIGIN = "http://localhost:3000";

describe("PLAYGROUND_ROUTES", () => {
  it("only lists routes that genuinely have a full terminal representation", () => {
    // /playground itself is excluded — it is the page doing the comparing.
    expect(PLAYGROUND_ROUTES.map((r) => r.path).sort()).toEqual(["/", "/dashboard", "/explore", "/help"].sort());
    expect(PLAYGROUND_ROUTES.every((r) => r.terminal === "full")).toBe(true);
  });

  it("resolves through the same registry the real curl response uses, for every tab", async () => {
    for (const route of PLAYGROUND_ROUTES) {
      const key = route.path.slice(1);
      const colored = await resolveContentTerminalText(key, new URLSearchParams(), { origin: ORIGIN, colors: true });
      const plain = await resolveContentTerminalText(key, new URLSearchParams(), { origin: ORIGIN, colors: false });
      expect(stripAnsi(colored!)).toContain("CURL-MOI ÇA");
      expect(colored).toContain("\u001b[");
      expect(plain).toBe(stripAnsi(colored!));
    }
  });
});

describe("renderPlaygroundText", () => {
  it("keeps every line within 80 columns, colored and uncolored", () => {
    for (const colors of [true, false]) {
      const text = renderPlaygroundText(ORIGIN, undefined, colors);
      for (const line of stripAnsi(text).split("\n")) {
        expect(displayWidth(line)).toBeLessThanOrEqual(80);
      }
    }
  });

  it("points to the real comparable routes using the given origin, and contains no HTML or demo wording", () => {
    const text = renderPlaygroundText(ORIGIN, undefined, false);
    for (const route of PLAYGROUND_ROUTES) {
      expect(text).toContain(`${ORIGIN}${route.path}`);
    }
    expect(text).not.toMatch(/<[a-zA-Z!/][^>]*>/);
    expect(text).not.toMatch(/d[ée]mo/i);
  });
});
