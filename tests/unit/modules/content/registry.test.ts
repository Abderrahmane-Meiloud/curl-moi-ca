import { describe, expect, it } from "vitest";
import stripAnsi from "strip-ansi";
import { resolveContentTerminalText } from "@/modules/content/terminal/registry";

const NO_PARAMS = new URLSearchParams();
const ORIGIN = "http://localhost:3000";
const COLORS_ON = { origin: ORIGIN, colors: true };
const COLORS_OFF = { origin: ORIGIN, colors: false };

describe("resolveContentTerminalText", () => {
  it('dispatches "" to the home renderer', async () => {
    const text = await resolveContentTerminalText("", NO_PARAMS, COLORS_ON);
    expect(stripAnsi(text!)).toContain("CURL-MOI ÇA / ACCUEIL");
    expect(stripAnsi(text!)).toContain("CHIFFRES CLÉS");
  });

  it('dispatches "help" to the help renderer', async () => {
    const text = await resolveContentTerminalText("help", NO_PARAMS, COLORS_ON);
    expect(stripAnsi(text!)).toContain("CURL-MOI ÇA / AIDE");
    expect(stripAnsi(text!)).toContain("curl -sS --max-time 10");
  });

  it('dispatches "dashboard" to the dashboard renderer', async () => {
    const text = await resolveContentTerminalText("dashboard", NO_PARAMS, COLORS_ON);
    expect(stripAnsi(text!)).toContain("TABLEAU DE BORD");
    expect(stripAnsi(text!)).toContain("Catégorie");
  });

  it('dispatches "explore" to the explore renderer, honoring query params', async () => {
    const withoutFilter = await resolveContentTerminalText("explore", NO_PARAMS, COLORS_ON);
    expect(stripAnsi(withoutFilter!)).toContain("EXPLORER");

    const filtered = await resolveContentTerminalText(
      "explore",
      new URLSearchParams({ category: "Architecture" }),
      COLORS_ON
    );
    expect(stripAnsi(filtered!)).toContain('catégorie="Architecture"');
  });

  it('dispatches "explore/<id>" to the detail renderer for a real id', async () => {
    const text = await resolveContentTerminalText("explore/negotiation", NO_PARAMS, COLORS_ON);
    expect(stripAnsi(text!)).toContain("NÉGOCIATION DE CONTENU HTTP");
    expect(stripAnsi(text!)).toContain("La même route examine Accept et User-Agent");
  });

  it('returns null for "explore/<unknown-id>" (caller turns this into a 404)', async () => {
    expect(await resolveContentTerminalText("explore/does-not-exist", NO_PARAMS, COLORS_ON)).toBeNull();
  });

  it('dispatches "playground" to its web-only notice', async () => {
    const text = await resolveContentTerminalText("playground", NO_PARAMS, COLORS_ON);
    expect(stripAnsi(text!)).toContain("BAC À SABLE");
    expect(stripAnsi(text!)).toContain("/dashboard");
  });

  it("D4: never echoes unsafe control characters from the search query into the output", async () => {
    const cp = (...codePoints: number[]) => String.fromCodePoint(...codePoints);
    const payload = `a${cp(0x202e)}b${cp(0x90, 0x9d)}${cp(0x1b)}[2J${cp(0x1b)}]0;pwn${cp(0x07)}x`;
    const unsafe = new RegExp(`[\u0080-\u009F\u202A-\u202E\u2066-\u2069]`);
    for (const options of [COLORS_ON, COLORS_OFF]) {
      const text = await resolveContentTerminalText("explore", new URLSearchParams({ q: payload }), options);
      const visible = stripAnsi(text!);
      expect(visible).toContain('recherche="abx"');
      expect(visible).not.toMatch(unsafe);
      expect(visible).not.toContain("pwn");
      for (const line of visible.split("\n")) expect(line.length).toBeLessThanOrEqual(80);
    }
  });


  it("returns null for any unrecognized key", async () => {
    expect(await resolveContentTerminalText("does-not-exist", NO_PARAMS, COLORS_ON)).toBeNull();
    expect(await resolveContentTerminalText("explore/", NO_PARAMS, COLORS_ON)).toBeNull();
  });

  it("uses the real public origin passed in, not a hardcoded localhost, for navigation commands", async () => {
    const text = await resolveContentTerminalText("", NO_PARAMS, {
      origin: "https://deployed.example.com",
      colors: false,
    });
    expect(text).toContain("https://deployed.example.com/help");
    expect(text).not.toContain("localhost");
  });

  describe("color option", () => {
    it("includes real ANSI SGR codes when colors are on (the default)", async () => {
      const text = await resolveContentTerminalText("", NO_PARAMS, COLORS_ON);
      expect(text).toContain("\u001b[");
    });

    it("produces zero ANSI codes when colors are off", async () => {
      const text = await resolveContentTerminalText("", NO_PARAMS, COLORS_OFF);
      expect(text).not.toContain("\u001b[");
      expect(text).toBe(stripAnsi(text!));
    });

    it("stays within 80 visible columns in both modes", async () => {
      for (const options of [COLORS_ON, COLORS_OFF]) {
        const text = await resolveContentTerminalText("dashboard", NO_PARAMS, options);
        for (const line of stripAnsi(text!).split("\n")) {
          expect(line.length).toBeLessThanOrEqual(80);
        }
      }
    });
  });
});
