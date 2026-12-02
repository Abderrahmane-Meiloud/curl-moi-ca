/**
 * Minimal ANSI SGR (Select Graphic Rendition) color helper — color/style
 * codes only. No cursor movement, screen clearing, or other executable
 * control sequences are ever produced here.
 *
 * Colors are applied as the LAST step, wrapping already-finalized,
 * already-sanitized, already-width-correct plain text (see
 * `platform/terminal/text.ts`'s `sanitizeLine`/`wrapParagraph` and
 * `layout.ts`'s width-aware padding, both unchanged and untouched by
 * color). `string-width` (used throughout this engine for width
 * measurement) already ignores ANSI escape sequences internally, so
 * wrapping a line in color after it's been measured/padded never changes
 * its visible width — this is what lets `displayWidth(line) <= 80` keep
 * holding for colored output without re-deriving it per call site.
 */

const RESET = "\u001b[0m";

export const ANSI_COLORS = {
  orange: "38;2;255;101;52",
  cream: "38;2;255;249;246",
  muted: "38;2;190;155;135",
} as const;

export type AnsiColorName = keyof typeof ANSI_COLORS;

/** Wraps `text` in the given color's SGR code + reset, or returns it unchanged if `enabled` is false. */
export function paint(text: string, color: AnsiColorName, enabled: boolean): string {
  if (!enabled || text.length === 0) return text;
  return `\u001b[${ANSI_COLORS[color]}m${text}${RESET}`;
}
