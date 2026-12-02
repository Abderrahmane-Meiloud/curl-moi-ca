import { describe, expect, it } from "vitest";
import stripAnsi from "strip-ansi";
import {
  getDashboardContent,
  getExploreContent,
  getExploreDetailContent,
  getHelpContent,
  getHomeContent,
} from "@/modules/content/content.service";
import { renderHomeText } from "@/modules/content/terminal/renderers/home";
import { renderHelpText } from "@/modules/content/terminal/renderers/help";
import { renderDashboardText } from "@/modules/content/terminal/renderers/dashboard";
import { renderExploreText } from "@/modules/content/terminal/renderers/explore";
import { renderExploreDetailText } from "@/modules/content/terminal/renderers/explore-detail";
import { displayWidth } from "@/platform/terminal/text";

const MAX_WIDTH = 80;
const ORIGIN = "http://localhost:3000";

function linesOf(text: string): string[] {
  return text.split("\n");
}

/** Width must stay ≤80 once ANSI is stripped — explicit per the Phase 07 brief, even though `displayWidth` already ignores ANSI internally. */
function expectAllLinesWithinWidth(text: string) {
  for (const line of linesOf(stripAnsi(text))) {
    expect(displayWidth(line)).toBeLessThanOrEqual(MAX_WIDTH);
  }
}

function expectNoHtml(text: string) {
  expect(stripAnsi(text)).not.toMatch(/<[a-zA-Z!/][^>]*>/);
}

function expectNoDemoWording(text: string) {
  expect(stripAnsi(text)).not.toMatch(/d[ée]mo/i);
}

describe("renderHomeText", () => {
  it("keeps every line within the 80-column limit (colored and uncolored)", async () => {
    const content = await getHomeContent();
    expectAllLinesWithinWidth(renderHomeText(content, ORIGIN));
    expectAllLinesWithinWidth(renderHomeText(content, ORIGIN, undefined, false));
  });

  it("contains no HTML tags or script content, and no demo wording", async () => {
    const text = renderHomeText(await getHomeContent(), ORIGIN);
    expectNoHtml(text);
    expectNoDemoWording(text);
  });

  it("ends with a single trailing newline", async () => {
    const text = renderHomeText(await getHomeContent(), ORIGIN);
    expect(text.endsWith("\n")).toBe(true);
    expect(text.endsWith("\n\n")).toBe(false);
  });

  it("is colored by default and uses real ANSI SGR codes, not just plain text", async () => {
    const text = renderHomeText(await getHomeContent(), ORIGIN);
    expect(text).toContain("\u001b[");
    expect(stripAnsi(text)).not.toContain("\u001b[");
  });

  it("produces no ANSI codes at all when colors are disabled", async () => {
    const text = renderHomeText(await getHomeContent(), ORIGIN, undefined, false);
    expect(text).not.toContain("\u001b[");
    expect(text).toBe(stripAnsi(text));
  });

  it("includes the real public origin in navigation commands, not a hardcoded one", async () => {
    const text = renderHomeText(await getHomeContent(), "https://dualis.example.com");
    expect(text).toContain("curl.exe --max-time 10 https://dualis.example.com/dashboard");
  });
});

describe("renderHelpText", () => {
  it("keeps every line within the 80-column limit, including curl commands", async () => {
    expectAllLinesWithinWidth(renderHelpText(await getHelpContent(ORIGIN), ORIGIN));
  });

  it("includes every curl example as a copyable, prefixed line", async () => {
    const content = await getHelpContent(ORIGIN);
    const text = renderHelpText(content, ORIGIN);
    for (const example of content.curlExamples) {
      expect(stripAnsi(text)).toContain(`$ ${example.command}`);
    }
  });

  it("contains no HTML tags or script content, and no demo wording", async () => {
    const text = renderHelpText(await getHelpContent(ORIGIN), ORIGIN);
    expectNoHtml(text);
    expectNoDemoWording(text);
  });
});

describe("renderDashboardText", () => {
  it("keeps every line within the 80-column limit", async () => {
    expectAllLinesWithinWidth(renderDashboardText(await getDashboardContent(), ORIGIN));
  });

  it("contains no HTML tags or script content, and no demo wording", async () => {
    const text = renderDashboardText(await getDashboardContent(), ORIGIN);
    expectNoHtml(text);
    expectNoDemoWording(text);
  });

  it("includes every category from the real breakdown", async () => {
    const content = await getDashboardContent();
    const text = renderDashboardText(content, ORIGIN);
    for (const entry of content.categoryBreakdown) {
      expect(stripAnsi(text)).toContain(entry.category);
    }
  });

  it("includes every route path from the real route overview", async () => {
    const content = await getDashboardContent();
    const text = renderDashboardText(content, ORIGIN);
    for (const route of content.routes) {
      expect(stripAnsi(text)).toContain(route.path);
    }
  });
});

describe("renderExploreText", () => {
  it("keeps every line within the 80-column limit, unfiltered and filtered", async () => {
    expectAllLinesWithinWidth(renderExploreText(await getExploreContent(), ORIGIN));
    expectAllLinesWithinWidth(renderExploreText(await getExploreContent({ category: "Architecture" }), ORIGIN));
    expectAllLinesWithinWidth(renderExploreText(await getExploreContent({ query: "HTTP" }), ORIGIN));
  });

  it("contains no HTML tags or script content, and no demo wording", async () => {
    const text = renderExploreText(await getExploreContent(), ORIGIN);
    expectNoHtml(text);
    expectNoDemoWording(text);
  });

  it("reflects the active filter in the summary line", async () => {
    const text = renderExploreText(await getExploreContent({ category: "Design" }), ORIGIN);
    expect(stripAnsi(text)).toContain('catégorie="Design"');
  });

  it("handles an empty result set without throwing or producing empty table rows", async () => {
    const text = renderExploreText(await getExploreContent({ query: "zzzznonexistentzzzz" }), ORIGIN);
    expectAllLinesWithinWidth(text);
    expect(stripAnsi(text)).toContain("Aucune ressource");
  });
});

describe("renderExploreDetailText", () => {
  it("keeps every line within the 80-column limit and contains the resource content", async () => {
    const explore = await getExploreContent();
    const detail = await getExploreDetailContent(explore.resources[0].id);
    const text = renderExploreDetailText(detail!, ORIGIN);
    expectAllLinesWithinWidth(text);
    expect(stripAnsi(text)).toContain(detail!.resource.category);
  });

  it("contains no HTML tags or script content, and no demo wording", async () => {
    const explore = await getExploreContent();
    const detail = await getExploreDetailContent(explore.resources[0].id);
    const text = renderExploreDetailText(detail!, ORIGIN);
    expectNoHtml(text);
    expectNoDemoWording(text);
  });
});
