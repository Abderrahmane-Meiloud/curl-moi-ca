import { describe, expect, it } from "vitest";
import {
  getDashboardContent,
  getExploreContent,
  getExploreDetailContent,
  getHelpContent,
  getHomeContent,
  getNavLinks,
} from "@/modules/content/content.service";
import { ROUTE_OVERVIEW } from "@/modules/content/content.fixtures";

const ORIGIN = "http://localhost:3000";

describe("content-service", () => {
  it("getHomeContent returns stats, resources and nav links", async () => {
    const content = await getHomeContent();
    expect(content.title).toBe("curl-moi ça");
    expect(content.stats.length).toBeGreaterThan(0);
    expect(content.resources.length).toBeGreaterThan(0);
    expect(content.navLinks.length).toBeGreaterThan(0);
  });

  it("getHomeContent's key figures are computed from real data, not hardcoded", async () => {
    const content = await getHomeContent();
    const terminalRouteCount = ROUTE_OVERVIEW.filter((r) => r.hasTerminal).length;
    const routeStat = content.stats.find((s) => s.id === "text-routes");
    const resourceStat = content.stats.find((s) => s.id === "resources");
    expect(routeStat?.value).toBe(String(terminalRouteCount));
    expect(routeStat?.note).toContain(String(ROUTE_OVERVIEW.length));
    expect(resourceStat?.value).toBe(String(content.resources.length));
  });

  it("getHelpContent returns curl examples using the given origin, and notes", async () => {
    const content = await getHelpContent(ORIGIN);
    expect(content.curlExamples.length).toBeGreaterThan(0);
    expect(content.notes.length).toBeGreaterThan(0);
    for (const example of content.curlExamples) {
      expect(example.command).toMatch(/^curl /); // D2: portable default, not the Windows-only curl.exe
      expect(example.command).toContain(ORIGIN);
    }
  });

  it("getHelpContent documents ?color=never (D3) and curl.exe as the Windows alternative (D2)", async () => {
    const content = await getHelpContent(ORIGIN);
    expect(content.notes.join("\n")).toContain("?color=never");
    expect(content.notes.join("\n")).toContain("curl.exe");
    expect(content.curlExamples.some((e) => e.command.includes("color=never"))).toBe(true);
    // curl.exe appears only as documentation, never inside a copyable command.
    expect(content.curlExamples.some((e) => e.command.includes("curl.exe"))).toBe(false);
  });

  it("getHelpContent uses a different origin when given one (not hardcoded localhost)", async () => {
    const deployed = await getHelpContent("https://deployed.example.com");
    for (const example of deployed.curlExamples) {
      expect(example.command).toContain("https://deployed.example.com");
      expect(example.command).not.toContain("localhost");
    }
  });

  it("returns the same underlying data on repeated calls (single source of truth)", async () => {
    const first = await getHomeContent();
    const second = await getHomeContent();
    expect(first.stats).toEqual(second.stats);
    expect(first.resources).toEqual(second.resources);
  });

  it("getNavLinks returns the same nav links used by getHomeContent", async () => {
    const home = await getHomeContent();
    expect(getNavLinks()).toEqual(home.navLinks);
  });

  describe("getDashboardContent", () => {
    it("derives a real category breakdown that sums to the total resource count", async () => {
      const [dashboard, home] = await Promise.all([getDashboardContent(), getHomeContent()]);
      const sum = dashboard.categoryBreakdown.reduce((total, entry) => total + entry.count, 0);
      expect(sum).toBe(home.resources.length);
      expect(dashboard.categoryBreakdown.length).toBeGreaterThan(1);
    });

    it("sorts the breakdown by count descending", async () => {
      const dashboard = await getDashboardContent();
      const counts = dashboard.categoryBreakdown.map((e) => e.count);
      const sorted = [...counts].sort((a, b) => b - a);
      expect(counts).toEqual(sorted);
    });

    it("lists routes that match the platform's real terminal allowlist shape, distinguishing web-only routes", async () => {
      const dashboard = await getDashboardContent();
      expect(dashboard.routes.some((r) => r.path === "/playground" && r.hasTerminal === false)).toBe(
        true
      );
      expect(dashboard.routes.some((r) => r.path === "/" && r.hasTerminal === true)).toBe(true);
    });

    it("dashboard reports the same key figures as the home page (one computation, reused)", async () => {
      const [dashboard, home] = await Promise.all([getDashboardContent(), getHomeContent()]);
      expect(dashboard.stats).toEqual(home.stats);
    });
  });

  describe("getExploreContent", () => {
    it("returns all resources when no query or category is given", async () => {
      const [explore, home] = await Promise.all([getExploreContent(), getHomeContent()]);
      expect(explore.resources.length).toBe(home.resources.length);
      expect(explore.totalCount).toBe(home.resources.length);
      expect(explore.selectedCategory).toBeNull();
    });

    it("filters by category", async () => {
      const explore = await getExploreContent({ category: "Design" });
      expect(explore.resources.length).toBeGreaterThan(0);
      expect(explore.resources.every((r) => r.category === "Design")).toBe(true);
      expect(explore.selectedCategory).toBe("Design");
    });

    it("ignores an unknown category rather than returning zero results", async () => {
      const explore = await getExploreContent({ category: "NotARealCategory" });
      expect(explore.selectedCategory).toBeNull();
      expect(explore.resources.length).toBe(explore.totalCount);
    });

    it("filters by a case-insensitive text query over title and summary", async () => {
      const explore = await getExploreContent({ query: "HTTP" });
      expect(explore.resources.length).toBeGreaterThan(0);
      expect(
        explore.resources.every(
          (r) => r.title.toLowerCase().includes("http") || r.summary.toLowerCase().includes("http")
        )
      ).toBe(true);
    });

    it("returns an empty result set for a query that matches nothing", async () => {
      const explore = await getExploreContent({ query: "zzzznonexistentzzzz" });
      expect(explore.resources).toEqual([]);
      expect(explore.totalCount).toBeGreaterThan(0);
    });

    it("combines query and category filters", async () => {
      const explore = await getExploreContent({ query: "HTTP", category: "Design" });
      expect(explore.resources).toEqual([]);
    });
  });

  describe("getExploreDetailContent", () => {
    it("returns the matching resource for a known id", async () => {
      const explore = await getExploreContent();
      const knownId = explore.resources[0].id;
      const detail = await getExploreDetailContent(knownId);
      expect(detail).not.toBeNull();
      expect(detail?.resource.id).toBe(knownId);
    });

    it("returns null for an unknown id (caller is responsible for a real 404)", async () => {
      expect(await getExploreDetailContent("does-not-exist")).toBeNull();
    });
  });

  describe("no visible 'demo' terminology", () => {
    it("none of the user-visible content strings mention demo/démo/démonstration", async () => {
      const [home, help, dashboard, explore] = await Promise.all([
        getHomeContent(),
        getHelpContent(ORIGIN),
        getDashboardContent(),
        getExploreContent(),
      ]);
      const haystacks = [
        home.title,
        home.tagline,
        home.intro,
        ...home.stats.flatMap((s) => [s.label, s.note ?? ""]),
        ...home.resources.flatMap((r) => [r.title, r.summary, r.category]),
        help.title,
        help.intro,
        ...help.notes,
        ...help.curlExamples.flatMap((e) => [e.label, e.command]),
        dashboard.title,
        dashboard.intro,
        explore.title,
        explore.intro,
      ];
      const offender = haystacks.find((s) => /d[ée]mo/i.test(s));
      expect(offender).toBeUndefined();
    });
  });
});
