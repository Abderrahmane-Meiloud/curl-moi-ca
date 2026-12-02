import { describe, expect, it } from "vitest";
import {
  displayWidth,
  padDisplayEnd,
  sanitizeLine,
  truncateToWidth,
  wrapParagraph,
} from "@/platform/terminal/text";
import { alignedList, divider, keyValueRows, table } from "@/platform/terminal/layout";

const WIDTH = 80;

const cp = (...codePoints: number[]) => String.fromCodePoint(...codePoints);

function expectAllLinesWithinWidth(lines: string[], width: number = WIDTH) {
  for (const line of lines) {
    expect(displayWidth(line)).toBeLessThanOrEqual(width);
  }
}

describe("sanitizeLine", () => {
  it("strips ANSI escape sequences", () => {
    expect(sanitizeLine("\u001b[31mred text\u001b[0m")).toBe("red text");
  });

  it("strips control characters", () => {
    expect(sanitizeLine("a\u0007b\u0000c")).toBe("abc");
  });

  it("collapses embedded line breaks and tabs into single spaces", () => {
    expect(sanitizeLine("line one\nline two\ttabbed")).toBe("line one line two tabbed");
  });

  it("handles empty input", () => {
    expect(sanitizeLine("")).toBe("");
  });

  // Payloads confirmed during the engineering audit (D4). Built from code points
  // so the invisible characters are visible in this source file.
  it("D4: removes bidi override/embedding/isolate controls (U+202E Trojan-Source style)", () => {
    expect(sanitizeLine(`a${cp(0x202e)}b`)).toBe("ab");
    expect(sanitizeLine(`x${cp(0x202a, 0x202b, 0x202c, 0x202d)}y${cp(0x2066, 0x2067, 0x2068, 0x2069)}z`)).toBe("xyz");
    expect(sanitizeLine(`m${cp(0x200e)}e${cp(0x200f)}n${cp(0x61c)}u`)).toBe("menu");
  });

  it("D4: removes C1 control characters (U+0080-U+009F), including 8-bit DCS/OSC/CSI introducers", () => {
    expect(sanitizeLine(`a${cp(0x90, 0x9d)}b`)).toBe("ab");
    expect(sanitizeLine(`a${cp(0x80, 0x85, 0x9f)}b`)).toBe("ab");
    expect(sanitizeLine(`a${cp(0x9b)}31mb`)).not.toMatch(/[\u0080-\u009F]/);
  });

  it("D4: removes invisible zero-width space, word joiner and BOM", () => {
    expect(sanitizeLine(`a${cp(0x200b)}b${cp(0x2060)}c${cp(0xfeff)}d`)).toBe("abcd");
  });

  it("D4: the combined audit payload leaves no unsafe character behind", () => {
    const payload = `a${cp(0x202e)}b${cp(0x90, 0x9d)}${cp(0x1b)}[2J${cp(0x1b)}]0;pwn${cp(0x07)}x`;
    expect(sanitizeLine(payload)).toBe("abx");
  });

  it("D4: preserves French accents, CJK, emoji and ZWJ emoji sequences", () => {
    expect(sanitizeLine("Café éàüç ÇA œ « »")).toBe("Café éàüç ÇA œ « »");
    expect(sanitizeLine("日本語")).toBe("日本語");
    const family = `👨${cp(0x200d)}👩${cp(0x200d)}👧`;
    expect(sanitizeLine(family)).toBe(family);
  });

  it("D4: stays within the width budget after sanitizing unsafe input", () => {
    const lines = wrapParagraph(`é${cp(0x202e, 0x90)} `.repeat(200), 80);
    for (const line of lines) expect(displayWidth(line)).toBeLessThanOrEqual(80);
  });
});

describe("displayWidth / padDisplayEnd", () => {
  it("measures display width for accented and wide characters correctly", () => {
    expect(displayWidth("café")).toBe(4);
    expect(displayWidth("日本語")).toBe(6); // each wide char counts as 2 columns
  });

  it("pads using display width, not string length", () => {
    const padded = padDisplayEnd("日本", 6);
    expect(displayWidth(padded)).toBe(6);
  });
});

describe("truncateToWidth", () => {
  it("leaves short strings untouched", () => {
    expect(truncateToWidth("short", 10)).toBe("short");
  });

  it("truncates long strings with an ellipsis within the width budget", () => {
    const result = truncateToWidth("a".repeat(20), 10);
    expect(displayWidth(result)).toBeLessThanOrEqual(10);
    expect(result.endsWith("…")).toBe(true);
  });
});

describe("truncateToWidth edge cases", () => {
  it("returns an empty string for a non-positive width", () => {
    expect(truncateToWidth("abc", 0)).toBe("");
    expect(truncateToWidth("abc", -3)).toBe("");
  });

  it("never exceeds a width of 1 and never splits a wide character or surrogate pair", () => {
    for (const input of ["abc", "日本語", "😀😀"]) {
      const result = truncateToWidth(input, 1);
      expect(displayWidth(result)).toBeLessThanOrEqual(1);
      expect(result).toBe("…");
    }
  });
});

describe("wrapParagraph", () => {
  it("wraps text to the given width", () => {
    const lines = wrapParagraph("word ".repeat(40).trim(), 20);
    expectAllLinesWithinWidth(lines, 20);
    expect(lines.length).toBeGreaterThan(1);
  });

  it("hard-breaks a long unbroken string with no spaces", () => {
    const lines = wrapParagraph("x".repeat(200), 20);
    expectAllLinesWithinWidth(lines, 20);
  });

  it("returns a single empty line for empty input", () => {
    expect(wrapParagraph("", 80)).toEqual([""]);
  });

  it("wraps accented and wide-character text without exceeding width", () => {
    const lines = wrapParagraph("Chaîne avec accents éàüç ".repeat(10), 30);
    expectAllLinesWithinWidth(lines, 30);
  });
});

describe("divider", () => {
  it("divider never exceeds the requested width", () => {
    expect(divider(WIDTH).length).toBe(WIDTH);
    expect(displayWidth(divider(WIDTH))).toBe(WIDTH);
  });
});

describe("keyValueRows", () => {
  it("keeps every line within width, including wrapped continuations", () => {
    const rows = [
      { key: "Metric", value: "A" },
      { key: "A very long label that should still be bounded", value: "x".repeat(120) },
      { key: "Empty", value: "" },
    ];
    const lines = keyValueRows(rows, WIDTH);
    expectAllLinesWithinWidth(lines);
    expect(lines.length).toBeGreaterThanOrEqual(rows.length);
  });

  it("handles an empty row list", () => {
    expect(keyValueRows([], WIDTH)).toEqual([]);
  });

  it("stays within width in a narrow layout", () => {
    const lines = keyValueRows(
      [{ key: "Label", value: "A moderately long value that needs wrapping" }],
      24
    );
    expectAllLinesWithinWidth(lines, 24);
  });
});

describe("table", () => {
  it("keeps every border and content line within width", () => {
    const lines = table(
      ["Metric", "Value", "Note"],
      [
        ["Public URLs", "2", "/ and /help"],
        ["Max width", "80", "columns, enforced on every line of output"],
      ],
      WIDTH
    );
    expectAllLinesWithinWidth(lines);
    expect(lines[0]).toMatch(/^\+.*\+$/);
  });

  it("stays within a narrower width", () => {
    const lines = table(["A", "B"], [["short", "x".repeat(50)]], 40);
    expectAllLinesWithinWidth(lines, 40);
  });

  it("returns an empty array when there are no headers", () => {
    expect(table([], [])).toEqual([]);
  });
});

describe("alignedList", () => {
  it("keeps every line within width for long free-text bodies", () => {
    const lines = alignedList(
      [
        {
          heading: "A resource title",
          fields: [{ label: "Category", value: "Architecture" }],
          body: "A long summary sentence that definitely needs to be wrapped across several lines of terminal output to stay readable.",
        },
      ],
      WIDTH
    );
    expectAllLinesWithinWidth(lines);
  });

  it("handles an empty item list", () => {
    expect(alignedList([], WIDTH)).toEqual([]);
  });
});
