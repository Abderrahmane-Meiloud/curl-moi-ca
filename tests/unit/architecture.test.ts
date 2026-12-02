import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  buildGraph,
  checkLayerRules,
  checkRouteCatalogConsistency,
  listAppPageRoutes,
  findCycles,
} from "../../scripts/check-architecture.mjs";
import { getExploreContent } from "@/modules/content/content.service";
import { CONTENT_ROUTES } from "@/modules/content/routes";
import { resolveContentTerminalText } from "@/modules/content/terminal/registry";

const SRC_ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "src");

/**
 * Gate D: enforceable architecture tests.
 *
 * The first two `describe` blocks run the real checker against the real
 * `src/` import graph — these are the tests that actually protect the
 * architecture going forward. The "negative fixtures" block demonstrates
 * that the checking functions themselves catch a real violation when one
 * exists, using small in-memory fake graphs, not by temporarily breaking
 * real source files.
 *
 * Known limitation (documented, not fixed here): this analyzes only
 * static `import`/`export ... from` declarations. A dynamic `import()` or
 * `require()` call would not be followed. None exist in `src/` today.
 */

describe("architecture: import graph (real src/ tree)", () => {
  const graph = buildGraph(SRC_ROOT);

  it("has no import cycles", () => {
    const cycles = findCycles(graph);
    expect(cycles, `Found cycle(s): ${cycles.map((c) => c.join(" -> ")).join("; ")}`).toEqual([]);
  });

  it("has no forbidden layer dependencies", () => {
    const violations = checkLayerRules(graph);
    const message = violations.map((v) => `${v.file} -> ${v.dep}: ${v.reason}`).join("\n");
    expect(violations, `Violations:\n${message}`).toEqual([]);
  });

  it("analyzed a non-trivial number of files (sanity check that the walker isn't silently empty)", () => {
    expect(graph.size).toBeGreaterThan(15);
  });
});

describe("architecture: route catalog (real modules)", () => {
  it("keeps the route catalog and src/app page routes in sync", () => {
    const violations = checkRouteCatalogConsistency({
      catalogPaths: CONTENT_ROUTES.map((route) => route.path),
      pagePaths: listAppPageRoutes(SRC_ROOT),
    });
    expect(violations).toEqual([]);
  });

  it("has unique ids and paths", () => {
    expect(new Set(CONTENT_ROUTES.map((r) => r.id)).size).toBe(CONTENT_ROUTES.length);
    expect(new Set(CONTENT_ROUTES.map((r) => r.path)).size).toBe(CONTENT_ROUTES.length);
  });

  it("dispatches every catalog route to a renderer (the dynamic family with a real id)", async () => {
    const options = { origin: "http://localhost:3000", colors: false };
    // Data-independent: use whatever the repository currently serves, so replacing the dataset does not break this test.
    const [{ id: anyResourceId }] = (await getExploreContent()).resources;
    for (const route of CONTENT_ROUTES) {
      const key = route.path.replace("[id]", anyResourceId).replace(/^\//, "");
      await expect(resolveContentTerminalText(key, new URLSearchParams(), options)).resolves.not.toBeNull();
    }
  });

  it("returns null for an unknown id, an empty id and an unknown route", async () => {
    const emptyParams = new URLSearchParams();
    const options = { origin: "http://localhost:3000", colors: false };
    await expect(resolveContentTerminalText("explore/does-not-exist", emptyParams, options)).resolves.toBeNull();
    await expect(resolveContentTerminalText("explore/", emptyParams, options)).resolves.toBeNull();
    await expect(resolveContentTerminalText("nope", emptyParams, options)).resolves.toBeNull();
  });
});

describe("architecture: negative fixtures (demonstrate the checks actually catch violations)", () => {
  it("findCycles detects a simple two-file cycle", () => {
    const fakeGraph = new Map([
      ["a.ts", { rawSpecifiers: ["./b"], internalDeps: new Set(["b.ts"]) }],
      ["b.ts", { rawSpecifiers: ["./a"], internalDeps: new Set(["a.ts"]) }],
    ]);
    const cycles = findCycles(fakeGraph);
    expect(cycles.length).toBeGreaterThan(0);
  });

  it("findCycles reports no cycles for a fixture with none", () => {
    const fakeGraph = new Map([
      ["a.ts", { rawSpecifiers: ["./b"], internalDeps: new Set(["b.ts"]) }],
      ["b.ts", { rawSpecifiers: [], internalDeps: new Set() }],
    ]);
    expect(findCycles(fakeGraph)).toEqual([]);
  });

  it("checkLayerRules flags platform/terminal depending on a feature module", () => {
    const fakeGraph = new Map([
      [
        "platform/terminal/fake.ts",
        {
          rawSpecifiers: ["@/modules/content/content.service"],
          internalDeps: new Set(["modules/content/content.service.ts"]),
        },
      ],
    ]);
    const violations = checkLayerRules(fakeGraph);
    expect(violations).toHaveLength(1);
    expect(violations[0].reason).toMatch(/platform\/terminal must not depend on feature-specific/);
  });

  it("checkLayerRules flags the application layer depending on the concrete repository implementation", () => {
    const fakeGraph = new Map([
      [
        "modules/content/content.service.ts",
        {
          rawSpecifiers: ["./content.repository.in-memory"],
          internalDeps: new Set(["modules/content/content.repository.in-memory.ts"]),
        },
      ],
    ]);
    const violations = checkLayerRules(fakeGraph);
    expect(violations).toHaveLength(1);
    expect(violations[0].reason).toMatch(/never the concrete infrastructure implementation directly/);
  });

  it("checkLayerRules flags the application layer depending on terminal presentation", () => {
    const fakeGraph = new Map([
      [
        "modules/content/content.service.ts",
        {
          rawSpecifiers: ["./terminal/renderers/home"],
          internalDeps: new Set(["modules/content/terminal/renderers/home.ts"]),
        },
      ],
    ]);
    const violations = checkLayerRules(fakeGraph);
    expect(violations).toHaveLength(1);
    expect(violations[0].reason).toMatch(/application must not depend on terminal presentation/);
  });

  it("checkLayerRules does NOT flag the application layer reading static fixtures directly", () => {
    const fakeGraph = new Map([
      [
        "modules/content/content.service.ts",
        {
          rawSpecifiers: ["./content.fixtures"],
          internalDeps: new Set(["modules/content/content.fixtures.ts"]),
        },
      ],
    ]);
    expect(checkLayerRules(fakeGraph)).toEqual([]);
  });

  it("checkLayerRules flags shared/ui depending on feature internals", () => {
    const fakeGraph = new Map([
      [
        "shared/ui/Fake.tsx",
        {
          rawSpecifiers: ["@/modules/content/content.models"],
          internalDeps: new Set(["modules/content/content.models.ts"]),
        },
      ],
    ]);
    const violations = checkLayerRules(fakeGraph);
    expect(violations).toHaveLength(1);
    expect(violations[0].reason).toMatch(/shared\/ui must not depend on feature internals/);
  });

  it("checkRouteCatalogConsistency flags a catalog route with no page", () => {
    const violations = checkRouteCatalogConsistency({ catalogPaths: ["/", "/extra"], pagePaths: ["/"] });
    expect(violations).toContainEqual(
      expect.objectContaining({ path: "/extra", reason: expect.stringContaining("no src/app page.tsx") })
    );
  });

  it("checkRouteCatalogConsistency flags a page missing from the catalog", () => {
    const violations = checkRouteCatalogConsistency({ catalogPaths: ["/"], pagePaths: ["/", "/orphan"] });
    expect(violations).toContainEqual(
      expect.objectContaining({ path: "/orphan", reason: expect.stringContaining("missing from the route catalog") })
    );
  });

  it("checkRouteCatalogConsistency reports nothing for a consistent fixture", () => {
    expect(checkRouteCatalogConsistency({ catalogPaths: ["/", "/help"], pagePaths: ["/help", "/"] })).toEqual([]);
  });

  it("checkLayerRules flags the route catalog importing anything internal", () => {
    const fakeGraph = new Map([
      [
        "modules/content/routes.ts",
        { rawSpecifiers: ["./content.models"], internalDeps: new Set(["modules/content/content.models.ts"]) },
      ],
    ]);
    const violations = checkLayerRules(fakeGraph);
    expect(violations).toHaveLength(1);
    expect(violations[0].reason).toMatch(/route catalog must stay dependency-free/);
  });
});
