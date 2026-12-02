import { describe, expect, it } from "vitest";
import stripAnsi from "strip-ansi";
import {
  getPlaygroundTerminalText,
  PLAYGROUND_ROUTES,
  renderPlaygroundTerminalNotice,
} from "@/modules/content/terminal/playground-routes";
import { displayWidth } from "@/platform/terminal/text";

const ORIGIN = "http://localhost:3000";

describe("PLAYGROUND_ROUTES", () => {
  it("only lists routes that genuinely have a terminal representation", () => {
    // /playground itself is intentionally excluded — it's the page doing the comparing.
    expect(PLAYGROUND_ROUTES.map((r) => r.path).sort()).toEqual(
      ["/", "/dashboard", "/explore", "/help"].sort()
    );
  });
});

describe("getPlaygroundTerminalText", () => {
  it("returns real, matching terminal text for each known route", async () => {
    for (const route of PLAYGROUND_ROUTES) {
      const text = await getPlaygroundTerminalText(route.key, ORIGIN);
      expect(text).not.toBeNull();
      expect(stripAnsi(text!)).toContain("CURL-MOI ÇA");
    }
  });

  it("returns null for an unknown key", async () => {
    expect(await getPlaygroundTerminalText("not-a-real-route", ORIGIN)).toBeNull();
  });

  it("honors the colors flag (used by the web Playground page, which embeds this in HTML)", async () => {
    const colored = await getPlaygroundTerminalText("home", ORIGIN, undefined, true);
    const plain = await getPlaygroundTerminalText("home", ORIGIN, undefined, false);
    expect(colored).toContain("\u001b[");
    expect(plain).not.toContain("\u001b[");
  });
});

describe("renderPlaygroundTerminalNotice", () => {
  it("keeps every line within 80 columns, colored and uncolored", () => {
    for (const colors of [true, false]) {
      const text = renderPlaygroundTerminalNotice(ORIGIN, undefined, colors);
      for (const line of stripAnsi(text).split("\n")) {
        expect(displayWidth(line)).toBeLessThanOrEqual(80);
      }
    }
  });

  it("points to the real comparable routes using the given origin, and contains no HTML or demo wording", () => {
    const text = renderPlaygroundTerminalNotice(ORIGIN, undefined, false);
    for (const route of PLAYGROUND_ROUTES) {
      expect(text).toContain(`${ORIGIN}${route.path}`);
    }
    expect(text).not.toMatch(/<[a-zA-Z!/][^>]*>/);
    expect(text).not.toMatch(/d[ée]mo/i);
  });
});
