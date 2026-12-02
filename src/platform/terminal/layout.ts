import {
  DEFAULT_WIDTH,
  displayWidth,
  padDisplayEnd,
  sanitizeLine,
  truncateToWidth,
  wrapParagraph,
} from "@/platform/terminal/text";

export { DEFAULT_WIDTH };

/**
 * Page-composition primitives built on top of `text.ts`. Every function
 * returns an array of already-wrapped, already-sanitized lines, each
 * guaranteed to be at most `width` display columns wide. `table()` assumes
 * `width` is large enough for its column count (roughly `3 * columns + 1`
 * characters of border/padding overhead); callers with very narrow layouts
 * or long free-text fields should prefer `alignedList()` instead.
 */

export interface KeyValueRow {
  key: string;
  value: string;
}

export interface AlignedListItem {
  heading: string;
  fields?: Array<{ label: string; value: string }>;
  body?: string;
}

export function heading(text: string, width: number = DEFAULT_WIDTH): string[] {
  const wrapped = wrapParagraph(sanitizeLine(text).toUpperCase(), width);
  const underlineWidth = Math.min(width, Math.max(0, ...wrapped.map(displayWidth)));
  return [...wrapped, "=".repeat(underlineWidth)];
}

export function divider(width: number = DEFAULT_WIDTH, char: string = "-"): string {
  return char.repeat(Math.max(0, width));
}

export function paragraph(text: string, width: number = DEFAULT_WIDTH): string[] {
  return wrapParagraph(text, width);
}

export function keyValueRows(rows: KeyValueRow[], width: number = DEFAULT_WIDTH): string[] {
  if (rows.length === 0) return [];

  const separator = ": ";
  const longestKey = Math.max(0, ...rows.map((row) => displayWidth(sanitizeLine(row.key))));
  const keyColumnWidth = Math.max(1, Math.min(longestKey, Math.floor(width * 0.4)));
  const valueWidth = Math.max(1, width - keyColumnWidth - separator.length);
  const continuationIndent = " ".repeat(keyColumnWidth + separator.length);

  const lines: string[] = [];
  for (const row of rows) {
    const key = truncateToWidth(sanitizeLine(row.key), keyColumnWidth);
    const keyCell = padDisplayEnd(key, keyColumnWidth);
    const wrappedValue = wrapParagraph(row.value, valueWidth);

    lines.push(`${keyCell}${separator}${wrappedValue[0]}`);
    for (const extra of wrappedValue.slice(1)) {
      lines.push(`${continuationIndent}${extra}`);
    }
  }
  return lines;
}

/** Fixed-width bordered table using portable ASCII borders. */
export function table(
  headers: string[],
  rows: string[][],
  width: number = DEFAULT_WIDTH
): string[] {
  const columnCount = headers.length;
  if (columnCount === 0) return [];

  const overhead = 3 * columnCount + 1; // "| " + " | " separators + " |"
  const usableWidth = Math.max(columnCount, width - overhead);
  const baseColWidth = Math.floor(usableWidth / columnCount);
  const remainder = usableWidth - baseColWidth * columnCount;
  const colWidths = headers.map((_, index) => baseColWidth + (index < remainder ? 1 : 0));

  const renderRow = (cells: string[]): string[] => {
    const wrappedCells = colWidths.map((colWidth, index) =>
      wrapParagraph(cells[index] ?? "", colWidth)
    );
    const lineCount = Math.max(1, ...wrappedCells.map((cellLines) => cellLines.length));
    const lines: string[] = [];
    for (let lineIndex = 0; lineIndex < lineCount; lineIndex++) {
      const parts = colWidths.map((colWidth, index) =>
        padDisplayEnd(wrappedCells[index][lineIndex] ?? "", colWidth)
      );
      lines.push(`| ${parts.join(" | ")} |`);
    }
    return lines;
  };

  const ruleLine = `+${colWidths.map((colWidth) => "-".repeat(colWidth + 2)).join("+")}+`;

  return [ruleLine, ...renderRow(headers), ruleLine, ...rows.flatMap(renderRow), ruleLine];
}

/** Bulleted list of items, suitable for long free-text fields or narrow layouts. */
export function alignedList(items: AlignedListItem[], width: number = DEFAULT_WIDTH): string[] {
  const bulletIndent = "  ";
  const contentWidth = Math.max(1, width - bulletIndent.length);
  const lines: string[] = [];

  items.forEach((item, index) => {
    lines.push(...wrapParagraph(`- ${sanitizeLine(item.heading)}`, width));

    for (const field of item.fields ?? []) {
      const fieldLine = `${sanitizeLine(field.label)}: ${sanitizeLine(field.value)}`;
      lines.push(...wrapParagraph(fieldLine, contentWidth).map((line) => bulletIndent + line));
    }

    if (item.body) {
      lines.push(...wrapParagraph(item.body, contentWidth).map((line) => bulletIndent + line));
    }

    if (index < items.length - 1) lines.push("");
  });

  return lines;
}

export function section(
  title: string,
  bodyLines: string[],
  width: number = DEFAULT_WIDTH
): string[] {
  return [...heading(title, width), "", ...bodyLines];
}

export function composePage(sections: string[][], width: number = DEFAULT_WIDTH): string {
  void width; // width validation happens within each section-building function
  const nonEmptySections = sections.filter((s) => s.length > 0);
  const lines = nonEmptySections.flatMap((s, index) =>
    index < nonEmptySections.length - 1 ? [...s, ""] : s
  );
  return `${lines.join("\n")}\n`;
}
