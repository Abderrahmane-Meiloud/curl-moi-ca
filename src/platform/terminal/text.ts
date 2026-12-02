import stringWidth from "string-width";
import stripAnsi from "strip-ansi";
import wrapAnsi from "wrap-ansi";

/**
 * Low-level, pure text primitives for the terminal engine. Every function
 * here measures width with `string-width` (display columns, Unicode-aware)
 * rather than `string.length` (UTF-16 code units), so accents and wide
 * CJK/emoji characters are accounted for correctly.
 */

export const DEFAULT_WIDTH = 80;

const CONTROL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

/**
 * Characters that are not ANSI sequences but still unsafe or deceptive in a
 * terminal: C1 control codes (U+0080–U+009F, e.g. 8-bit CSI/OSC/DCS
 * introducers), bidirectional embedding/override/isolate controls and
 * directional marks (U+202A–U+202E, U+2066–U+2069, U+200E, U+200F, U+061C —
 * Trojan-Source style reordering), and invisible zero-width/BOM characters
 * (U+200B, U+2060, U+FEFF). Deliberately NOT removed: ZWJ/ZWNJ
 * (U+200D/U+200C), which legitimate emoji sequences and some scripts need,
 * and all accented letters.
 */
const UNSAFE_UNICODE =
  /[\u0080-\u009F\u061C\u200B\u200E\u200F\u202A-\u202E\u2060\u2066-\u2069\uFEFF]/g;

/**
 * Makes untrusted content safe for a single display line: strips ANSI
 * escape sequences, strips other control characters, and collapses any
 * embedded line breaks/tabs into single spaces so one logical field can
 * never inject extra terminal lines.
 */
export function sanitizeLine(input: string): string {
  const withoutAnsi = stripAnsi(input);
  const withoutControlChars = withoutAnsi.replace(CONTROL_CHARS, "").replace(UNSAFE_UNICODE, "");
  return withoutControlChars
    .replace(/[\r\n\t]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function displayWidth(input: string): number {
  return stringWidth(input);
}

/** Pads `input` with spaces on the right until it reaches `width` display columns. */
export function padDisplayEnd(input: string, width: number): string {
  const currentWidth = displayWidth(input);
  if (currentWidth >= width) return input;
  return input + " ".repeat(width - currentWidth);
}

/**
 * Truncates `input` to at most `width` display columns, appending an
 * ellipsis when truncation occurs. Used as a last-resort guard for single
 * tokens too long to wrap (e.g. a long unbroken string with no spaces).
 */
export function truncateToWidth(input: string, width: number): string {
  if (displayWidth(input) <= width) return input;
  if (width <= 1) return input.slice(0, width);

  let result = "";
  for (const char of input) {
    const candidate = result + char;
    if (displayWidth(candidate) + 1 > width) break;
    result = candidate;
  }
  return `${result}…`;
}

/**
 * Wraps a single paragraph of sanitized text to `width` display columns.
 * Delegates to `wrap-ansi`, which already measures with `string-width`
 * internally and handles long unbroken tokens by hard-breaking them.
 */
export function wrapParagraph(text: string, width: number = DEFAULT_WIDTH): string[] {
  const sanitized = sanitizeLine(text);
  if (sanitized === "") return [""];
  const wrapped = wrapAnsi(sanitized, width, { hard: true, trim: true });
  return wrapped.split("\n");
}
