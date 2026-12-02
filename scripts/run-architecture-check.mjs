#!/usr/bin/env node
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildGraph, checkLayerRules, findCycles } from "./check-architecture.mjs";

// This plain Node script cannot execute .ts sources (no loader registered), so it
// only runs the cycle/layer checks. Catalog-vs-pages consistency needs the real
// TypeScript catalog and runs in tests/unit/architecture.test.ts (authoritative).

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
  "\nNote: route catalog / page consistency is checked in tests/unit/architecture.test.ts " +
    "(it needs the TypeScript catalog, which Vitest loads)."
);

process.exit(exitCode);
