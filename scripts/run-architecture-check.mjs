#!/usr/bin/env node
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildGraph, checkLayerRules, findCycles } from "./check-architecture.mjs";

// This plain Node script can't execute .ts sources directly (no loader is
// registered), so it only runs the cycle/layer-dependency checks, which
// work from the file system alone. Route registry / Proxy matcher
// consistency needs the real TERMINAL_PATHS/config/registry TS modules
// loaded, which `tests/unit/architecture.test.ts` does via Vitest — that
// test is the authoritative check for that rule; this CLI is a convenience
// wrapper over the cycle/layer checks for `npm run check:architecture`.

const PROJECT_ROOT = path.resolve(fileURLToPath(new URL("..", import.meta.url)));
const SRC_ROOT = path.join(PROJECT_ROOT, "src");

const graph = buildGraph(SRC_ROOT);
const cycles = findCycles(graph);
const layerViolations = checkLayerRules(graph);

let exitCode = 0;

console.log(`Analyzed ${graph.size} source files under src/.`);

if (cycles.length > 0) {
  exitCode = 1;
  console.log(`\nFAIL - ${cycles.length} import cycle(s) found:`);
  for (const cycle of cycles) console.log(`  - ${cycle.join(" -> ")}`);
} else {
  console.log("PASS - no import cycles");
}

if (layerViolations.length > 0) {
  exitCode = 1;
  console.log(`\nFAIL - ${layerViolations.length} layer-dependency violation(s):`);
  for (const v of layerViolations) console.log(`  - ${v.file} -> ${v.dep}: ${v.reason}`);
} else {
  console.log("PASS - no forbidden layer dependencies");
}

console.log(
  "\nNote: route registry / Proxy matcher consistency is checked in tests/unit/architecture.test.ts " +
    "(it imports the real TERMINAL_PATHS/config/registry TS modules directly via Vitest, which this " +
    "plain Node script cannot do without a build step)."
);

process.exit(exitCode);
