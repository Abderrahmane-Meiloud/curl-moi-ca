# DUALIS — Phase 01.1: Architecture Audit & Behavior-Preserving Refactoring

Workspace: `C:\Nuit de linfo\dualis`

## Role and mission
Act as a senior software architect and hands-on TypeScript/Next.js engineer. Improve the existing working project through evidence-driven refactoring. Optimize for cohesion, explicit ownership, readable code, low coupling and ease of adapting to an unknown future national challenge. Do not optimize for a large folder tree or architectural buzzwords.

## Non-negotiable constraints
- Do not delete or recreate the project, scaffold a replacement, change frameworks, or rewrite the working terminal engine from scratch.
- Preserve existing behavior, shared data, public URLs, visual appearance, accessibility, copy buttons and demo labeling. No new product pages, database, authentication, AI, Docker or deployment. Do not invent the national challenge.
- Keep React, Next.js App Router, strict TypeScript, Tailwind CSS, HTTP negotiation, Vitest, Playwright and real curl verification.
- Work only in the workspace. Preserve user files. Do not push, publish, commit or initialize Git without explicit approval. If no Git exists, make a reversible local source/config backup outside the project tree within the workspace parent only with approval; otherwise use a clearly identified non-destructive backup inside the workspace excluded from tooling, or report the lack of rollback and ask before risky changes. Never copy secrets, node_modules or build caches into backups.
- Stop after this phase. Preparation must comply with competition rules; do not claim final competition compliance.

## Gate A — inspect actual code and establish baseline
Read PROMPT_PHASE_01.md, README.md, docs/ARCHITECTURE.md, docs/DECISIONS.md, docs/PHASE_01_REPORT.md, package.json, tsconfig, Next config, proxy, every relevant source file and all tests. Inspect actual imports and exports, not just the directory tree. Record current ownership, dependency graph, public route behavior, duplicate route definitions, coupling, circular dependencies, unused code and over-abstraction. Distinguish verified defects from future risks and stylistic preferences. Check git status without mutating it.
Run existing typecheck, lint, unit tests, build, HTTP verification and e2e scripts; inspect package.json for exact commands. Capture baseline output. Expected reported baseline: 51 unit tests, 19 HTTP checks, 8 browser tests. Do not blindly trust prior reports. If baseline fails, diagnose and document before refactoring; do not hide failures. Capture representative browser screenshots and terminal outputs for comparison. Do not kill unrelated processes.

## Gate B — architecture decisions
Use a feature-based modular monolith with pragmatic ports/adapters where useful. Proposed direction (adapt to actual code):
```
src/
  app/                         # Next routes, layouts, route handlers, CSS
  modules/content/              # current demo content feature
    domain/                     # meaningful framework-independent models/rules only
    application/                # shared use cases, repository contracts if justified
    infrastructure/             # fixture data and in-memory repository implementation
    presentation/web/           # feature-specific React UI
    presentation/terminal/      # feature-specific text composition
  platform/http/                # negotiation and route dispatch concerns
  platform/terminal/            # reusable pure rendering engine
  shared/ui/                    # truly generic React UI primitives
  shared/utils/                 # only genuinely shared utilities
  proxy.ts                      # Next convention, thin adapter
```
Do not create empty layers, speculative interfaces, generic base repositories, service locators, unnecessary barrel exports or one-file directories just to match this tree. A small feature may use a flat module with clearly named files. Keep conventions where Next requires them. Document a current-to-target file mapping and rationale for each move. Do not claim a file is defective merely because it is named core or data. Choose the minimum structural changes that improve actual maintainability.

Dependency direction: framework adapters and presentation call application; application depends on domain and necessary contracts, never on concrete infrastructure, React, Next or terminal presentation. Infrastructure implements contracts; composition wires implementations at an explicit server-side boundary. Keep composition simple (function parameters/factories where warranted, no DI framework). Domain must not import presentation/platform/infrastructure. Platform terminal must not import feature-specific content, React or Next. Shared UI must not import feature internals. Avoid circular imports and hidden cross-feature dependencies. Keep server-only data/services out of client bundles using appropriate boundaries; do not mark pure universal modules server-only unnecessarily.

## Gate C — incremental implementation
1. Move feature-owned models, fixture data, service and repository into coherent ownership. Preserve actual semantics and single source of truth; no duplicate fixtures. Separate repository contract from implementation if actual coupling justifies it. Avoid forcing a database abstraction where not needed.
2. Move feature-specific web markup out of overly large route files when beneficial; retain thin App Router entrypoints and existing server/client component behavior. Keep genuinely reusable UI shared. Preserve Tailwind tokens and appearance.
3. Separate feature-specific terminal blocks/renderers from the reusable text/layout engine; preserve pure functions and width/control-character safeguards. Do not split cohesive engine files arbitrarily.
4. Improve HTTP ownership and route mapping: use a single typed runtime registry for supported public paths and terminal dispatch where practical. Next proxy matcher requires statically analyzable literals: retain required static matcher declaration, and enforce agreement with the registry by tests instead of using unsupported dynamic config. Keep proxy lightweight; no data fetching in proxy. Preserve query strings, methods, no rewrite loops, assets/framework internals exclusion, correct statuses and direct internal-route behavior. Do not treat internal rewrite routes as a security boundary.
5. Preserve documented HTML Vary framework limitation and verified no-store mitigation. Verify both representations in production mode. Do not force unsupported header hacks. Document any remaining deployment/CDN risk. Unknown top-level path HTML 404 is a documented Phase 01 behavior; do not silently broaden scope.
6. Update all imports, aliases, test paths, coverage configuration and documentation. Remove obsolete copies only after proving replacements and references are correct. Avoid unrelated formatting churn or dependency upgrades.
Run relevant tests and typecheck after each small migration; fix regressions before proceeding.

## Gate D — architecture and regression verification
Add enforceable architecture tests (prefer existing tooling, TypeScript AST/import analysis or a small justified dev dependency). Check static imports, re-exports and resolvable aliases; detect cycles within relevant source graph, forbidden layer dependencies and route registry/matcher consistency. Test the checks with a small negative fixture or equivalent demonstration; avoid regex-only checks that miss obvious violations. Document limitations such as runtime dynamic imports. No new framework just for architecture tests.
Run the full baseline suite again. Preserve existing assertions; do not weaken or delete tests to obtain green status. If tests are moved/renamed, show mapping. Verify full shared-content parity where practical (not just one title), real browser HTML and curl plain text on `/` and `/help`, standard jury command `curl.exe -sL --max-time 10 http://localhost:<port>/`, explicit Accept precedence, HEAD no body, query handling, 404, assets, no-store and alternating representations, 80 display columns, Unicode/control characters, and absence of orphan server processes. Report uncovered edge cases rather than silently changing established policy (e.g. both supported media types explicitly excluded). Compare screenshots and terminal output to baseline; no unapproved redesign. Local timing is not proof of deployed timing.

## Gate E — deliver evidence and stop
Update docs/ARCHITECTURE.md and docs/DECISIONS.md accurately. Create docs/PHASE_01_1_REPORT.md with:
- Before/after actual directory trees and dependency diagram.
- Audit findings classified as confirmed defect, risk or preference, with file/line evidence.
- File movement mapping and reasons, dependency rules, architecture test evidence.
- Baseline versus final command outputs and counts, coverage scope, HTTP headers and representative curl output, browser screenshot locations.
- Behavioral parity evidence, exact remaining deviations, rollback method, unresolved blockers and decisions made without user approval.
- Acceptance table PASS/FAIL/BLOCKED, no false claims of success. If any gate fails, report it and stop rather than starting Phase 02.

Execute the refactoring, not just a proposal, within the above constraints. The goal is a smaller, clearer, maintainable architecture that another engineer can navigate and extend. Stop for human review after Phase 01.1.
