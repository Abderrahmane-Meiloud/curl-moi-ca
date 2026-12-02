import type {
  CategoryCount,
  CurlExample,
  ResourceItem,
  StatItem,
  NavLink,
  RouteInfo,
} from "@/modules/content/content.models";
import { DEFAULT_WIDTH, divider, paragraph, table } from "@/platform/terminal/layout";
import { alignedList } from "@/platform/terminal/layout";
import { sanitizeLine, truncateToWidth } from "@/platform/terminal/text";
import { paint } from "@/platform/terminal/ansi";
import { buildCurlCommand } from "@/modules/content/curl-command";

/**
 * Feature-owned, page-agnostic text blocks built from the reusable
 * `platform/terminal` engine. Page renderers (`./renderers/*`) compose
 * these into full pages. Color is always applied LAST, to already
 * width-correct plain lines — see `platform/terminal/ansi.ts`.
 */

/** "APP NAME / PAGE LABEL" + a full-width divider — the compact branded header. */
export function brandHeader(
  appName: string,
  pageLabel: string,
  width: number = DEFAULT_WIDTH,
  colors: boolean = true
): string[] {
  const title = truncateToWidth(sanitizeLine(`${appName} / ${pageLabel}`).toUpperCase(), width);
  const rule = divider(width, "━");
  return [paint(title, "cream", colors), paint(rule, "orange", colors)];
}

/** "01 / SECTION TITLE" — a numbered section heading, no divider beneath it (kept compact). */
export function numberedSection(
  num: number,
  title: string,
  bodyLines: string[],
  width: number = DEFAULT_WIDTH,
  colors: boolean = true
): string[] {
  const label = truncateToWidth(sanitizeLine(`${String(num).padStart(2, "0")} / ${title}`).toUpperCase(), width);
  return [paint(label, "orange", colors), "", ...bodyLines];
}

export function introBlock(text: string, width: number = DEFAULT_WIDTH): string[] {
  return paragraph(text, width);
}

export function statsTable(stats: StatItem[], width: number = DEFAULT_WIDTH): string[] {
  const rows = stats.map((stat) => [
    stat.label,
    stat.unit ? `${stat.value} ${stat.unit}` : stat.value,
    stat.note ?? "",
  ]);
  return table(["Mesure", "Valeur", "Remarque"], rows, width);
}

export function resourcesList(resources: ResourceItem[], width: number = DEFAULT_WIDTH): string[] {
  if (resources.length === 0) {
    return paragraph("Aucune ressource ne correspond à cette recherche ou à ce filtre.", width);
  }
  return alignedList(
    resources.map((resource) => ({
      heading: resource.title,
      fields: [{ label: "Catégorie", value: resource.category }],
      body: resource.summary,
    })),
    width
  );
}

/**
 * Navigation as complete, copyable curl commands (not bare paths) — using
 * the real public origin, never a hardcoded `localhost`.
 */
export function navigationCommandsBlock(
  links: NavLink[],
  origin: string,
  width: number = DEFAULT_WIDTH,
  colors: boolean = true
): string[] {
  return links.flatMap((link, index) => {
    const command = buildCurlCommand(origin, ["--max-time", "10"], link.href);
    // Guards against an unusually long deployed origin pushing the line past
    // the width limit; local/typical origins never hit this.
    const line = truncateToWidth(`$ ${sanitizeLine(command)}`, width);
    const lines = [sanitizeLine(link.label), paint(line, "muted", colors)];
    return index < links.length - 1 ? [...lines, ""] : lines;
  });
}

export function categoryBreakdownTable(
  breakdown: CategoryCount[],
  width: number = DEFAULT_WIDTH
): string[] {
  const rows = breakdown.map((entry) => [entry.category, String(entry.count)]);
  return table(["Catégorie", "Ressources"], rows, width);
}

export function routesTable(routes: RouteInfo[], width: number = DEFAULT_WIDTH): string[] {
  const rows = routes.map((route) => [
    route.path,
    route.hasTerminal ? "oui" : "non (web uniquement)",
    route.description,
  ]);
  return table(["Route", "Terminal", "Description"], rows, width);
}

/** One-line summary of the current search/filter state, for the explore page. */
export function exploreSummaryLine(
  query: string,
  selectedCategory: string | null,
  matchCount: number,
  totalCount: number,
  width: number = DEFAULT_WIDTH
): string[] {
  const parts: string[] = [];
  if (query) parts.push(`recherche="${sanitizeLine(query)}"`);
  if (selectedCategory) parts.push(`catégorie="${sanitizeLine(selectedCategory)}"`);
  const filterText = parts.length > 0 ? ` (${parts.join(", ")})` : "";
  return paragraph(`${matchCount} / ${totalCount} ressource(s) affichée(s)${filterText}.`, width);
}

/**
 * Renders copyable curl commands. Commands are sanitized but intentionally
 * NOT wrapped, so they stay a single copy-pasteable line; callers must keep
 * example commands short enough to fit `width` with the "$ " prefix
 * (enforced by a unit test against `DEFAULT_WIDTH`).
 */
export function curlExamplesBlock(
  examples: CurlExample[],
  width: number = DEFAULT_WIDTH,
  colors: boolean = true
): string[] {
  return examples.flatMap((example, index) => {
    const lines = [
      ...paragraph(example.label, width),
      paint(`$ ${sanitizeLine(example.command)}`, "muted", colors),
    ];
    return index < examples.length - 1 ? [...lines, ""] : lines;
  });
}

export function notesList(notes: string[], width: number = DEFAULT_WIDTH): string[] {
  return notes.flatMap((note) => paragraph(`- ${note}`, width));
}
