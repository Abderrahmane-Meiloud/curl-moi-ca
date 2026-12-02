/**
 * Enforceable architecture checks for curl-moi ça's `src/` module graph.
 *
 * Uses the TypeScript compiler API (already a project dependency — no new
 * tooling added) to parse real import/export AST nodes, not regex, so
 * multi-line imports, `import type`, and `export ... from` re-exports are
 * all handled correctly.
 *
 * Checks performed:
 *   1. Import cycles within `src/` (DFS over the resolved internal graph).
 *   2. Forbidden layer dependencies (see LAYER_RULES below) — e.g. the
 *      content domain must not depend on infrastructure/presentation/React/
 *      Next, the reusable terminal/HTTP platform must not depend on any
 *      feature module, shared UI must not depend on feature internals.
 *   3. Route catalog / filesystem consistency (`checkRouteCatalogConsistency`)
 *      — every route in `modules/content/routes.ts` must have a matching
 *      `src/app/**`/page.tsx`, and every page must be in the catalog. (That
 *      every catalog route has a terminal renderer is enforced by the
 *      compiler: `registry.ts` types its renderers as
 *      `Record<ContentRouteId, …>`.)
 *
 * Known limitation: this only analyzes STATIC `import`/`export ... from`
 * declarations. It does not follow dynamic `import()` calls or `require()`
 * — there are none in the checked graph at the time of writing, but a
 * future dynamic import would silently bypass these checks.
 */

import fs from "node:fs";
import path from "node:path";
import ts from "typescript";

export function listSourceFiles(root) {
  const out = [];
  function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else if (/\.(ts|tsx)$/.test(entry.name) && !entry.name.endsWith(".d.ts")) {
        out.push(full);
      }
    }
  }
  walk(root);
  return out;
}

/** Real AST-based extraction of every static import/re-export specifier in a file. */
export function extractImportSpecifiers(filePath, sourceText) {
  const scriptKind = filePath.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
  const sourceFile = ts.createSourceFile(filePath, sourceText, ts.ScriptTarget.Latest, true, scriptKind);
  const specifiers = [];

  function visit(node) {
    if (
      (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) &&
      node.moduleSpecifier &&
      ts.isStringLiteral(node.moduleSpecifier)
    ) {
      specifiers.push(node.moduleSpecifier.text);
    }
    ts.forEachChild(node, visit);
  }

  visit(sourceFile);
  return specifiers;
}

function toPosix(p) {
  return p.split(path.sep).join("/");
}

/** Resolves a specifier to a `src/`-relative posix path, or null if it's external/unresolvable. */
export function resolveSpecifier(fromFile, specifier, srcRoot) {
  let targetNoExt;
  if (specifier.startsWith(".")) {
    targetNoExt = path.resolve(path.dirname(fromFile), specifier);
  } else if (specifier.startsWith("@/")) {
    targetNoExt = path.join(srcRoot, specifier.slice(2));
  } else {
    return null; // external package (next, react, zod, lucide-react, ...)
  }

  const candidates = [
    targetNoExt,
    `${targetNoExt}.ts`,
    `${targetNoExt}.tsx`,
    path.join(targetNoExt, "index.ts"),
    path.join(targetNoExt, "index.tsx"),
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
      return toPosix(path.relative(srcRoot, candidate));
    }
  }
  return null;
}

/**
 * @returns {Map<string, { rawSpecifiers: string[], internalDeps: Set<string> }>}
 */
export function buildGraph(srcRoot, files = listSourceFiles(srcRoot)) {
  const graph = new Map();
  for (const file of files) {
    const text = fs.readFileSync(file, "utf8");
    const rawSpecifiers = extractImportSpecifiers(file, text);
    const internalDeps = new Set();
    for (const spec of rawSpecifiers) {
      const resolved = resolveSpecifier(file, spec, srcRoot);
      if (resolved) internalDeps.add(resolved);
    }
    const key = toPosix(path.relative(srcRoot, file));
    graph.set(key, { rawSpecifiers, internalDeps });
  }
  return graph;
}

/** DFS cycle detection. Returns an array of cycles, each an array of node keys. */
export function findCycles(graph) {
  const WHITE = 0;
  const GRAY = 1;
  const BLACK = 2;
  const color = new Map([...graph.keys()].map((k) => [k, WHITE]));
  const cycles = [];

  function dfs(node, stackPath) {
    color.set(node, GRAY);
    for (const dep of graph.get(node)?.internalDeps ?? []) {
      const depColor = color.get(dep);
      if (depColor === GRAY) {
        const cycleStart = stackPath.indexOf(dep);
        cycles.push([...stackPath.slice(cycleStart), dep]);
      } else if (depColor === WHITE) {
        dfs(dep, [...stackPath, dep]);
      }
    }
    color.set(node, BLACK);
  }

  for (const node of graph.keys()) {
    if (color.get(node) === WHITE) dfs(node, [node]);
  }
  return cycles;
}

/**
 * Classifies a src-relative file path into an architectural layer.
 * Returns null for files with no enforced rules (e.g. `app/**`, `proxy.ts`
 * — these are framework-boundary/adapter code and may depend on anything).
 */
export function layerOf(file) {
  if (file.startsWith("platform/terminal/")) return "platform-terminal";
  if (file.startsWith("platform/http/")) return "platform-http";
  if (file.startsWith("shared/ui/")) return "shared-ui";
  if (file === "modules/content/routes.ts") return "content-routes";
  if (file === "modules/content/content.models.ts") return "content-domain";
  if (file === "modules/content/content.repository.ts") return "content-domain";
  if (file === "modules/content/content.repository.in-memory.ts") return "content-infrastructure";
  // Fixtures are static demo-copy constants, not a swappable persistence
  // implementation — content.service.ts (application) is deliberately
  // allowed to read them directly (see content.service.ts's own doc
  // comment). Only the concrete repository implementation above is
  // forbidden to application; fixtures get their own, unrestricted layer.
  if (file === "modules/content/content.fixtures.ts") return "content-fixtures";
  if (file === "modules/content/composition.ts") return "content-composition";
  if (file === "modules/content/content.service.ts") return "content-application";
  if (file.startsWith("modules/content/terminal/")) return "content-presentation-terminal";
  return null;
}

const EXTERNAL_FRAMEWORK_SPECIFIERS = [/^react($|\/)/, /^next($|\/)/, /^react-dom($|\/)/];

/**
 * Forbidden-dependency rules, expressed as predicates over (fromLayer,
 * resolved internal dep's layer/path) plus raw specifiers for external
 * package bans. Each rule returns a violation reason string, or null.
 */
function ruleViolation(fromFile, fromLayer, dep, depLayer, rawSpecifiers) {
  if (fromLayer === "content-domain") {
    if (depLayer && depLayer !== "content-domain") {
      return "domain must not depend on infrastructure, composition, application or presentation";
    }
    if (rawSpecifiers.some((s) => EXTERNAL_FRAMEWORK_SPECIFIERS.some((re) => re.test(s)))) {
      return "domain must not depend on React or Next";
    }
  }

  if (fromLayer === "content-routes" && dep) {
    return "the route catalog must stay dependency-free (it is imported by proxy.ts, the service and the registry)";
  }

  if (fromLayer === "content-application" && depLayer === "content-infrastructure") {
    return "application must depend on the repository contract (content.repository.ts) via composition.ts, never the concrete infrastructure implementation directly";
  }

  if (fromLayer === "content-application" && depLayer === "content-presentation-terminal") {
    return "application must not depend on terminal presentation — the playground page composes both via modules/content/terminal/playground-routes.ts instead";
  }

  if (fromLayer === "platform-terminal") {
    if (dep.startsWith("modules/") || dep.startsWith("app/")) {
      return "platform/terminal must not depend on feature-specific content or app code";
    }
    if (rawSpecifiers.some((s) => EXTERNAL_FRAMEWORK_SPECIFIERS.some((re) => re.test(s)))) {
      return "platform/terminal must not depend on React or Next";
    }
  }

  if (fromLayer === "platform-http" && dep.startsWith("modules/")) {
    return "platform/http must not depend on feature-specific modules";
  }

  if (fromLayer === "shared-ui" && dep.startsWith("modules/")) {
    return "shared/ui must not depend on feature internals";
  }

  return null;
}

export function checkLayerRules(graph) {
  const violations = [];
  for (const [file, { internalDeps, rawSpecifiers }] of graph) {
    const fromLayer = layerOf(file);
    if (!fromLayer) continue; // unconstrained (app/**, proxy.ts, etc.)

    // Rules that depend only on raw specifiers (react/next bans), checked once per file:
    const externalViolation = ruleViolation(file, fromLayer, "", null, rawSpecifiers);
    if (externalViolation && internalDeps.size === 0) {
      violations.push({ file, dep: "(external)", reason: externalViolation });
    }

    for (const dep of internalDeps) {
      const depLayer = layerOf(dep);
      const reason = ruleViolation(file, fromLayer, dep, depLayer, rawSpecifiers);
      if (reason) violations.push({ file, dep, reason });
    }
  }
  return violations;
}

/**
 * Route catalog / filesystem consistency. Pure function over plain arrays so
 * it is trivially unit-testable with negative fixtures.
 *
 * @param catalogPaths Next-style patterns from the catalog, e.g. "/", "/explore/[id]".
 * @param pagePaths    Routes derived from `src/app/**`/page.tsx` in the same syntax.
 */
export function checkRouteCatalogConsistency({ catalogPaths, pagePaths }) {
  const violations = [];
  const pageSet = new Set(pagePaths);
  const catalogSet = new Set(catalogPaths);
  for (const p of catalogPaths) {
    if (!pageSet.has(p)) violations.push({ path: p, reason: "in the route catalog but has no src/app page.tsx" });
  }
  for (const p of pagePaths) {
    if (!catalogSet.has(p)) violations.push({ path: p, reason: "has a src/app page.tsx but is missing from the route catalog" });
  }
  return violations;
}

/** Lists public page routes under `src/app` (excluding the internal terminal-response handler). */
export function listAppPageRoutes(srcRoot) {
  const appRoot = path.join(srcRoot, "app");
  const routes = [];
  function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (/^page\.tsx?$/.test(entry.name)) {
        const rel = toPosix(path.relative(appRoot, dir));
        routes.push(rel === "" ? "/" : `/${rel}`);
      }
    }
  }
  walk(appRoot);
  return routes;
}
