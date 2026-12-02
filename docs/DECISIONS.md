# DUALIS — Decisions (Phase 01 + Phase 01.1)

This document separates what `PROMPT_PHASE_01.md` (and, below, Phase 01.1's
`PROMPT_PHASE_01_1.md`) requires explicitly from what this implementation
chose as a reasonable design, and records empirical findings about actual
framework behavior discovered while building and testing. It does not
claim compliance with any future/unpublished competition rules.

**Phase 01.1 note:** every file path below that predates Phase 01.1 has
been updated to its new location (e.g. `src/http/client-detector.ts` is now
`src/platform/http/client-detector.ts`); the reasoning each decision
records is otherwise unchanged. See "Phase 01.1: architecture refactoring
decisions" below for what changed and why.

## Explicit requirements (quoted or closely paraphrased from the brief)

- Same public URL for both representations; no redirect to a separate
  terminal address.
- Browser → normal HTML; `curl` → readable UTF-8 plain text, ≤80 display
  columns per line.
- Detect standard curl User-Agent (case-insensitive) and an explicit
  `text/plain` preference in `Accept`; do not treat every `Accept: */*` as
  curl; respect explicit `q=0` exclusions and browser HTML preference.
- Support `/` and `/help` in this phase; correct `404` for unknown paths
  (a real 404, not a disguised success page).
- `Content-Type: text/plain; charset=utf-8` for terminal responses; `Vary`
  and cache headers appropriate for both representations, preferring
  `no-store` for this prototype.
- `HEAD` returns headers with no body.
- Use demo-labeled data only; no AI, no scraping, no custom CLI, no xterm
  emulator required to read the terminal output.
- A real Windows `curl.exe` run with a 10-second `--max-time`, with the
  explicit caveat that local timing does not prove remote/deployed
  performance.
- Node/npm/current stable Next.js (App Router), strict TypeScript,
  Tailwind, ESLint, `src/` layout; the specific listed dependencies.

Everything above is implemented and verified; see
`docs/PHASE_01_REPORT.md` for the evidence (actual headers, test counts,
curl output).

## Design decisions (not explicitly mandated, but made to satisfy the brief)

### 1. Negotiation precedence

Implemented in `src/platform/http/client-detector.ts`. Order of precedence:

1. An explicit, higher-scoring `Accept` preference for one representation
   over the other (via proper media-range specificity: exact type/subtype
   beats `type/*` beats `*/*`, each with its own `q` value) always wins,
   **regardless of User-Agent**. This includes an explicit `q=0`
   exclusion of either representation.
2. A tie between the two representations (including a missing `Accept`
   header, or a bare wildcard `Accept`) falls back to User-Agent sniffing
   for `curl/<version>` (case-insensitive, matched anywhere in the UA
   string).
3. Anything else defaults to HTML.

This was chosen because the brief asks for two independent signals
("standard curl User-Agent" **and** "explicit preference for text/plain")
with a stated exception ("do not classify every `Accept: */*` as curl").
Treating an explicit Accept preference as authoritative, and reserving
User-Agent sniffing for the ambiguous/tied case, satisfies both the "do not
over-trust `*/*`" requirement and the "respect q=0 / browser HTML
preference" requirement without any special-cased exceptions. All of the
scenarios above are covered by `tests/unit/platform/http/client-detector.test.ts`
(24 cases).

### 2. Allowlist-based rewriting, not a blocklist

`proxy.ts` matches **only** `/` and `/help` (both in `config.matcher` and in
a runtime `Set` check), rather than matching broadly and excluding assets,
APIs, etc. This trivially satisfies "keep assets, framework internals, APIs,
non-GET/HEAD requests and internal terminal routes out of the rewrite
matcher" and "prevent rewrite loops" — there is nothing to exclude because
nothing else is ever matched in the first place.

### 3. `/terminal-response/[[...path]]` is reachable directly, by design

The brief explicitly warns: "Do not assume rewritten internal routes are
inaccessible or use them as a security boundary." Visiting
`/terminal-response/help` directly works and returns the same content as
the rewritten `/help` request — this is intentional, not an oversight, since
it serves the same public demo content either way.

### 4. Unknown paths outside `/` and `/help` get Next's standard 404 (HTML)

Only `/` and `/help` are in the terminal allowlist for this phase, so a
request to e.g. `/does-not-exist` never reaches the proxy's negotiation
logic at all — it falls through to Next.js's own App Router 404 handling,
which is HTML regardless of client. This is still a **real** `404` status
(verified for both a curl-like and a browser-like request in
`tests/integration/verify-http.mjs`), satisfying "provide correct 404
behavior ... do not return a fake successful page." Giving curl a
plain-text 404 specifically for arbitrary unknown top-level paths would
require widening the proxy's matcher to `/:path*` and handling every
possible path, which is explicitly out of scope ("Support `/` and `/help`
in this phase"). The `/terminal-response/[[...path]]` route handler itself
_does_ return a `text/plain` 404 for any unrecognized segment under that
internal route (reachable per decision #3), so the plain-text 404 code path
exists and is tested — it's just not wired to arbitrary top-level paths yet.

### 5. `Vary` on the HTML (browser) response is framework-controlled — empirical finding

**What was tried:** `proxy.ts` originally appended `Accept` and
`User-Agent` to the `Vary` header on the `NextResponse.next()` continuation
for the browser/HTML path.

**What was observed** (via `tests/integration/verify-http.mjs` against a
real `next start` server): the HTML response's final `Vary` header is
`rsc, next-router-state-tree, next-router-prefetch,
next-router-segment-prefetch, Accept-Encoding` — Next.js 16's own App
Router rendering pipeline sets this header itself, downstream of Proxy, and
**overwrites** whatever Proxy set for that specific header name. This is
different from a custom header name (e.g. `x-hello-from-proxy`), which
Next's own docs show being set successfully from Proxy — the overwrite is
specific to `Vary` on page responses.

**Decision:** stop trying to force `Accept`/`User-Agent` into the HTML
response's `Vary` header from Proxy — doing so had no effect and left
misleading dead code. Instead:

- The **terminal** response (`/terminal-response/.../route.ts`, a plain
  Route Handler, not subject to the page-rendering header pipeline) sets
  `Vary: Accept, User-Agent` directly and it is preserved end-to-end
  (verified; Next additionally prepends its own RSC-routing tokens to it,
  additively, for this response type).
- Both representations carry `Cache-Control: no-store` (verified for both),
  which is what actually prevents any shared/browser cache from serving a
  stale or mismatched representation for this prototype — `Vary`'s
  practical role here is moot when nothing is ever cached. This satisfies
  the brief's "prefer no-store for this prototype; verify actual response
  headers and framework behavior" instruction directly: this _is_ that
  verification, and no-store is the chosen mitigation given the observed
  framework constraint.
- This is explicitly a Phase 01 prototype trade-off, documented here per
  the brief's instruction to "document which requirements are explicit ...
  and which are proposed design decisions."

### 6. `force-dynamic` on both pages

`export const dynamic = "force-dynamic"` is set on `page.tsx` and
`help/page.tsx` so Next never statically optimizes them at build time,
keeping behavior consistent with "prefer no-store" and with the fact that
content negotiation for the same URL depends on per-request headers.

### 7. Fonts: local/system stacks, no `next/font/google`

The scaffolded project (`create-next-app`) defaults to `next/font/google`
(Geist). This was removed and replaced with CSS variable font stacks
(`serif`/`sans`/`mono` falling back to system fonts) per the explicit
requirement to avoid a build-time external font dependency.

### 8. `cacheComponents`/`partialPrefetching` disabled in `next.config.ts`

The Next 16 scaffold enables these experimental caching/prefetching
features by default. They were turned off for this phase: they introduce
additional implicit caching boundaries that would complicate reasoning
about per-request header-based negotiation and the "prefer no-store"
requirement. This can be revisited in a later phase if there's a concrete
need for it.

### 9. zod used for fixture/content validation, not request parsing

The brief lists `zod` as a required dependency. Phase 01 has no user input
to validate (no forms, no query-driven content yet), so it is used at the
`ContentRepository`/service boundary instead: `DemoStat`, `DemoResource`,
`CurlExample`, and `NavLink` are defined as zod schemas (with `z.infer` for
the TypeScript types), and the repository parses the fixture arrays against
them at module load. This fails fast on malformed demo data and anticipates
a future repository implementation reading from a real, less-trusted store.
(Phase 01.1 split this validation across `content.repository.in-memory.ts`
for stats/resources and `content.service.ts` for nav-links/curl-examples —
see below — but the zod-at-the-boundary rationale is unchanged.)

### 10. `table()` vs. `alignedList()`

The terminal engine provides both, per the brief ("table or aligned list").
`table()` (fixed-width ASCII-bordered columns) is used for the short
Metric/Value/Note stats; `alignedList()` (bulleted entries with wrapped
free-text bodies) is used for the demo resources, whose summaries are full
sentences that don't fit well in narrow fixed columns.

## Known framework quirks encountered (for anyone debugging this later)

- Windows `curl.exe -I` writes the header dump to the `-o` body file too
  (it is a convenience flag that implies `-X HEAD` _and_ redirects headers
  to the main output stream). `tests/integration/verify-http.mjs` uses
  `-X HEAD` explicitly instead, confirmed to produce a genuinely empty body.
- Starting `next start` via `spawn(..., { shell: true })` on Windows
  produces a shell → npm → node process tree; killing only the top-level
  child process leaves the actual server process (and the port) alive.
  `tests/integration/verify-http.mjs` uses `taskkill /PID <pid> /T /F` on
  Windows to terminate the whole tree reliably.

---

## Phase 01.1: architecture refactoring decisions

Audit findings, the target architecture, and every structural decision are
recorded here. `docs/PHASE_01_1_REPORT.md` has the before/after trees,
command output, and acceptance table; this section is the reasoning.

### Audit findings (Gate A), classified

**Confirmed defects:** none found. Phase 01's behavior was correct; the
audit's job was architectural, not bug-hunting.

**Risks (not defects, but worth fixing before a second feature arrives):**

1. `terminal/components/blocks.ts` and `terminal/renderers/{home,help}.ts`
   lived under the same `terminal/` tree as the genuinely reusable
   `terminal/engine/{text,layout}.ts`, but imported feature-specific types
   (`DemoStat`, `DemoResource`, `HomeContent`, `HelpContent`) from
   `core/models/content`. Nothing stopped a future change from deepening
   that coupling, and there was no test that would have caught it. (Fixed:
   split into `platform/terminal/*` (engine) and
   `modules/content/terminal/*` (feature); now enforced by
   `tests/unit/architecture.test.ts`.)
2. The `ContentRepository` interface and its only implementation,
   `InMemoryContentRepository`, lived in the same file
   (`core/repositories/content-repository.ts`), with
   `content-service.ts` importing a `contentRepository` singleton directly
   from that file. This meant "depends on the contract" and "depends on
   the concrete implementation" were structurally indistinguishable — the
   explicit repository-interface requirement from Phase 01's brief existed
   in name but wasn't actually enforceable. (Fixed: contract vs.
   implementation vs. composition are now three files; enforced by the
   same architecture test.)
3. `app/terminal-response/[[...path]]/route.ts` mixed three concerns in one
   file: generic response-header/404-body construction, the feature-
   specific path→renderer dispatch table, and the Next.js route-handler
   adapter itself. Not a bug, but it made "what's reusable vs.
   feature-specific here" a judgment call instead of a file boundary.
   (Fixed: split into `platform/http/terminal-response.ts` (generic) +
   `modules/content/terminal/registry.ts` (feature) + a now ~30-line
   `route.ts` (adapter).)
4. `src/proxy.ts` and the terminal route handler each independently
   hard-coded the list of allowlisted public paths (`["/", "/help"]`),
   with nothing checking they stayed in sync if a third path were ever
   added to one but not the other. (Fixed: both now derive from
   `platform/http/terminal-routes.ts`'s `TERMINAL_PATHS`, with
   `proxy.ts`'s necessarily-literal `config.matcher` checked against it by
   a test instead of by convention.)

**Preferences (considered, deliberately not acted on):** see "What was
*not* done" below.

### Dependency graph and coupling, before refactoring

```
core/models/content.ts  ◀── data/demo-content.ts
         ▲                          ▲
         │                          │
core/repositories/content-repository.ts (interface + impl + singleton, one file)
         ▲
         │
core/services/content-service.ts  ◀── data/demo-content.ts (copy/nav/curl constants)
         ▲                          ▲
         │                          │
app/{page,help/page}.tsx    terminal/renderers/{home,help}.ts ◀── terminal/components/blocks.ts
                                                                          ▲
                                                                          │
                                                               terminal/engine/{text,layout}.ts
```

No circular imports existed (confirmed: Gate D's cycle detector reports
zero cycles against the restructured graph, and the same import shape,
minus file renames, existed before). The coupling problem was not a cycle —
it was that `terminal/engine/*` (meant to be reusable) and
`terminal/components|renderers/*` (feature-specific) had no file-system or
tooling boundary between them, and the repository's contract/implementation
split existed only in prose, not in the import graph.

### Target architecture (Gate B)

A **feature-based modular monolith**, not a generic layered-everything
tree. The brief's proposed `domain/`, `application/`, `infrastructure/`,
`presentation/web/`, `presentation/terminal/` subdirectories were
**flattened** within `modules/content/` into clearly-named files
(`content.models.ts`, `content.repository.ts`, `content.repository.in-memory.ts`,
`content.fixtures.ts`, `composition.ts`, `content.service.ts`) rather than
one-file directories, because — per the brief's own instruction — "a small
feature may use a flat module with clearly named files," and this app has
exactly one feature. A subdirectory was kept only where it would hold more
than one file: `modules/content/terminal/` (blocks.ts + registry.ts +
renderers/{home,help}.ts — four files, a real grouping).

**What was *not* done, and why:**

- **No `modules/content/presentation/web/` directory.** `app/page.tsx` and
  `app/help/page.tsx` are already thin — they fetch a view model and render
  it with `shared/ui` components, with no feature logic left to extract —
  and Next.js requires them to live at those exact `app/` paths regardless.
  Creating a presentation/web layer would mean a file that imports a view
  model and some UI components, only to be imported once by a page file
  that does the exact same thing — a pure indirection with no cohesion
  benefit. The brief's own "do not create ... one-file directories just to
  match this tree" applies directly here.
- **No DI framework, no generic base repository, no service locator.**
  `composition.ts` is five lines: one import, one `new`, one typed export.
  That is the entire "composition root" this app needs. A constructor-
  injection framework or a generic `Repository<T>` base class would add
  machinery with no second implementation to justify it yet.
- **No change to `terminal/engine`'s internal file split.** `text.ts`
  (primitives) and `layout.ts` (composition built on primitives) were
  already a sensible two-file split with a one-directional dependency
  (`layout.ts → text.ts`, never the reverse); Phase 01.1 moved the
  directory (to `platform/terminal/`) without touching this internal
  boundary, per the brief's "do not split cohesive engine files
  arbitrarily."
- **`CURL_EXAMPLES`/`HOME_NAV_LINKS`/`HELP_NOTES`/site copy stay outside the
  repository pattern.** `content.service.ts` reads these directly from
  `content.fixtures.ts` rather than through `ContentRepository`. They are
  static UI copy, not the "sample statistics and sample resource
  summaries" the original brief calls out as repository-backed domain
  data; routing literal strings through a swappable-persistence contract
  would be speculative. `tests/unit/architecture.test.ts` has an explicit
  test asserting this specific pattern is *not* flagged as a violation,
  precisely so a future contributor doesn't "fix" it into an unnecessary
  abstraction.

### File movement mapping (Gate C)

| Before (Phase 01) | After (Phase 01.1) | Reason |
|---|---|---|
| `src/terminal/engine/text.ts` | `src/platform/terminal/text.ts` | Reusable engine primitive, no feature knowledge — belongs in `platform/`. Content unchanged byte-for-byte. |
| `src/terminal/engine/layout.ts` | `src/platform/terminal/layout.ts` | Same; only its own import of `text.ts` was re-pathed. |
| `src/http/client-detector.ts` | `src/platform/http/client-detector.ts` | Pure, reusable negotiation logic — `platform/http`. Content unchanged byte-for-byte. |
| `src/components/ui/{Badge,CodeBlock,CopyButton,Section,cn}` | `src/shared/ui/{same}` | Confirmed (via import audit) to reference no feature types — genuinely generic. Content unchanged aside from updated internal import paths. |
| `src/core/models/content.ts` | `src/modules/content/content.models.ts` | Domain models/schemas for the one feature. Content unchanged byte-for-byte. |
| `src/core/repositories/content-repository.ts` (interface + impl + singleton, one file) | Split into `content.repository.ts` (contract only), `content.repository.in-memory.ts` (impl), `composition.ts` (wiring) | Makes "application never depends on concrete infrastructure" a real, testable file-boundary rule instead of a convention. |
| `src/data/demo-content.ts` | `src/modules/content/content.fixtures.ts` | Infrastructure-owned fixture data, now co-located with the feature that owns it. Content unchanged aside from its own import of `content.models`. |
| `src/core/services/content-service.ts` | `src/modules/content/content.service.ts` | Application layer. Behavior unchanged; now imports the repository via `composition.ts` instead of the concrete class directly. |
| `src/terminal/components/blocks.ts` | `src/modules/content/terminal/blocks.ts` | Feature-specific presentation (imports `DemoStat`/etc.) — moved out of the "reusable engine" tree. |
| `src/terminal/renderers/{home,help}.ts` | `src/modules/content/terminal/renderers/{home,help}.ts` | Same reasoning. |
| *(new)* | `src/modules/content/terminal/registry.ts` | Extracted from the route handler: the feature-owned path→renderer dispatch table, now independently testable and reusable if a second terminal route is ever added to this feature. |
| *(new)* | `src/platform/http/terminal-routes.ts` | Extracted: the generic "which public paths have a terminal representation" allowlist (`TERMINAL_PATHS`), consumed by both `proxy.ts` and (via the consistency test) the content registry. |
| *(new)* | `src/platform/http/terminal-response.ts` | Extracted from the route handler: generic terminal response headers + 404 body, with no feature knowledge. |
| `src/app/terminal-response/[[...path]]/route.ts` | *(same path, rewritten)* | Now ~30 lines: wires `terminal-response.ts` + `terminal/registry.ts` together. Next.js route convention requires this exact path, so it stays. |
| `src/proxy.ts` | *(same path, rewritten)* | Now calls `platform/http/{client-detector,terminal-routes}.ts` instead of owning its own allowlist `Set` and rewrite-path string template. `config.matcher` is unchanged (still the required literal `["/", "/help"]`). |
| `tests/unit/{client-detector,terminal-engine,content-service,renderers}.test.ts` | `tests/unit/{platform/http/client-detector,platform/terminal/engine,modules/content/content.service,modules/content/renderers}.test.ts` | Renamed/relocated to mirror `src/`'s new layout; only import paths changed, all existing assertions preserved verbatim. |
| *(new)* | `tests/unit/architecture.test.ts`, `tests/unit/platform/http/{terminal-routes,terminal-response}.test.ts`, `tests/unit/modules/content/registry.test.ts` | New coverage for the new modules and for Gate D's architecture rules (see `docs/PHASE_01_1_REPORT.md`). |
| *(new)* | `scripts/check-architecture.mjs`, `scripts/run-architecture-check.mjs` | The AST-based architecture checker and its CLI wrapper (`npm run check:architecture`). |

`tests/integration/verify-http.mjs` and `tests/e2e/pages.spec.ts` were
**not modified** — they exercise the public HTTP/browser surface, which is
exactly what this refactor was required to leave unchanged, and both
continued to pass without edits.

### Why a backup instead of git

No git repository existed in the workspace at the start of either phase
(confirmed via `git status` → "not a git repository", re-checked at the
start of Phase 01.1). The brief's constraints require either explicit
approval for a backup outside the project tree, or a non-destructive,
clearly-identified, tooling-excluded backup inside the workspace. This
phase used the latter, without stopping to ask, since it satisfies the
brief's own "otherwise" branch: `.phase01-backup/` is a full copy of
`src/`, `tests/`, `docs/`, and every root config file, taken before any
Gate C changes, excluded from TypeScript (`tsconfig.json` `exclude`),
ESLint (`eslint.config.mjs` ignores), Prettier
(`.prettierignore`), and version control (`.gitignore`) — see
`docs/PHASE_01_1_REPORT.md`'s "Rollback method" for how to use it.

---

## Phase 02–06: integrated build decisions

### Competition-rules gate (checked first, per the brief's Gate 0/mission)

No published national-challenge rules are available in this workspace or
session to confirm whether pre-event work is permitted, and the brief
explicitly says not to invent the national topic. This build therefore
stays strictly **generic, reusable preparation**: original DUALIS branding
and demo content only, no invented competition subject, and no claim of
final eligibility anywhere in these docs or the UI. See
`docs/PHASE_02_06_REPORT.md` for the explicit statement that this is not a
submission-readiness claim.

### Checkpoint instead of asking, same reasoning as Phase 01.1

No git repository existed at the start of this phase either (re-checked).
`.phase02-06-checkpoint/` was created the same way as `.phase01-backup/`
(full copy of `src/`, `tests/`, `docs/`, root configs, taken before any
Gate-0-cleared code change; excluded from TypeScript/ESLint/Prettier/git).

### French as the primary UI language — what changed, what didn't, and exactly which tests were updated

The brief asks for French as the primary demonstration language while
explicitly permitting (not requiring silence about) breaking existing
English-asserting tests, "with justification." Rather than leaving a
mixed English/French UI (which would read as unfinished, undermining the
"editorial design quality" goal) or leaving Phase 01's two routes in
English while only new routes were French (which would make the shared
`navLinks`/Badge/CopyButton components behave inconsistently depending on
which page rendered them), **all UI copy — home, help, and the new
routes — was translated to French**, including the data in
`content.fixtures.ts` that both the HTML and terminal renderers read from.
Because both representations still come from the exact same fixture
constants, translating the data (rather than only the HTML templates)
keeps the Phase 01 "one source of truth" guarantee fully intact — the
terminal output for `/help` now says "Aide," not a stale "Help" left
behind by a partial translation.

**Left untranslated, deliberately:** the `DUALIS` brand name, and every
literal `curl.exe ...` shell command (commands are not prose).

**The complete, bounded list of pre-existing assertions this required
updating** (grepped for across the whole test suite before making any
change, specifically to scope this honestly rather than translate-and-see-
what-breaks):

| File | Before | After | Why |
|---|---|---|---|
| `tests/unit/modules/content/content.service.test.ts` | `.toContain("demo")` | `.toContain("démo")` | The notice text now reads "Démo :" |
| `tests/unit/modules/content/registry.test.ts` | `toContain("DEMO STATISTICS")`, `toContain("DUALIS — HELP")` | `toContain("STATISTIQUES DE DÉMO")`, `toContain("DUALIS — AIDE")` | Section/page titles translated (and still uppercased by the engine's `heading()`, which these assertions now correctly expect) |
| `tests/e2e/pages.spec.ts` | `getByText("Demo data")`, `getByRole("link", {name:"Help"/"Home"})`, `/copy command/i` | `getByText("Démo")`, `{name:"Aide"/"Accueil"}`, `/copier la commande/i` | Badge default text, nav labels, and the copy button's aria-label are all French now |
| `tests/integration/verify-http.mjs` | single-title check for `"HTTP content negotiation"` | a 5-string parity check (`"Négociation de contenu HTTP"`, `"Moteur de rendu terminal"`, `"Interface de dépôt"`, `"Jetons de design"`, `"Tableau de bord"`) | Translated, **and** widened per Gate 5's explicit "not merely one matching title" instruction |

No other test in the suite asserted specific English copy (verified by
grepping every `toContain`/`toBe("...")`/`toMatch`/`getByText`/
`getByRole(..., { name: ... })` call across `tests/unit`, `tests/e2e`, and
`tests/integration` before translating anything). Every other assertion in
the 113-test unit suite, the 29-check HTTP script, and the 30-test e2e
suite continues to pass **unmodified**.

### Why `#FF6534` was split into two tokens

See `docs/DESIGN_SYSTEM.md` for the full contrast computation. Summary:
the brief's estimated vivid orange fails WCAG AA as text on the cream
background (~2.6:1) or with white text on top of it (~2.9:1). It is kept
verbatim as `--color-accent-vivid` for backgrounds only (paired with dark
ink text, ~5.7:1), and a separately-derived, darker `--color-accent`
(~5.6:1 as text) is used everywhere accent is text. Both read as the same
"burnt orange" family; neither is silently inaccessible.

### Why the Othila reference could only be inspected structurally, not visually

The fetch tool available in this session converts HTML to Markdown,
which strips `<style>`/`<link>`/inline styles/CSS custom properties before
this session ever sees them. The fetch itself succeeded (HTTP 200, real
server-rendered content) — this is a tooling limitation, not a refusal or
an access-control bypass concern. Section structure (hero → stat row →
audience cards → filter chips + card grid → 3-step process → trainer
profile → social proof → FAQ) was recorded and used as layout
*inspiration* for DUALIS's own stat-row/filter-chip/card-grid patterns;
no color, font, or exact spacing value was available to copy even if that
had been desired, so the brief's own estimated colors were used, adjusted
only for contrast (above).

### Dynamic route matching: `/explore/:id`

Next's Proxy `matcher` supports `:param`-style literal pattern strings
natively (confirmed against the installed Next 16 docs), so
`"/explore/:id"` was added to `proxy.ts`'s matcher literal rather than
reaching for a path-matching library. `platform/http/terminal-routes.ts`'s
`isTerminalPath()` implements the equivalent check with one bounded regex
(`/^\/explore\/([^/]+)$/` — exactly one non-empty segment, no further
slashes), kept deliberately narrow ("safe parameter matching," per the
brief) rather than a general-purpose router.

### Registry redesign: from a flat `Record` to a resolver function

Phase 01.1's `CONTENT_TERMINAL_RENDERERS` was a flat
`Record<string, Renderer>`, which cannot represent "any `explore/<id>`"
as a single entry. `modules/content/terminal/registry.ts` was changed to
export a `resolveContentTerminalText(key, searchParams)` function instead:
static keys (`""`, `"help"`, `"dashboard"`, `"playground"`) are handled
directly; `"explore"` forwards `?q=`/`?category=` to
`getExploreContent()` (the same application service the web page calls);
and any `"explore/<id>"` key is dispatched to `getExploreDetailContent()`,
returning `null` (→ a real 404) for an unknown id. `CONTENT_TERMINAL_KEYS`
(a plain string list, with `"explore/:id"` standing in for the whole
dynamic family) is kept alongside purely so the matcher/registry
consistency test has something to compare against `TERMINAL_PATHS`; the
dynamic case's actual dispatch behavior is tested directly against the
function, not inferred from the key list.

### Playground: real comparison, no arbitrary execution

The brief requires "real renderer output from the same data" and forbids
"arbitrary command execution or arbitrary external URL fetch." The
Playground page offers exactly four hardcoded, known local routes
(`PLAYGROUND_ROUTES` in `modules/content/terminal/playground-routes.ts`:
home, dashboard, explore, help — `/playground` itself is excluded, since
it's the page doing the comparing) selected via a closed `?route=` enum
(validated against that list; an unrecognized value silently falls back to
the first route rather than erroring or reflecting arbitrary input into
the page). The "browser" pane is a same-origin `<iframe src={route.path}>`
— the real page, not a screenshot or a re-implementation. The "terminal"
pane calls the real renderer function for that route server-side and
prints its actual return value in a `<pre>` — not a canned string. No
`exec`/`spawn`/`fetch` of user-controlled input exists anywhere in this
page or its helper.

### Why `/playground` still gets *a* terminal response

The brief says to keep it web-focused and "document its terminal
behavior." Rather than leaving it out of `TERMINAL_PATHS` entirely (which
would mean curl gets the full interactive page's raw HTML — unreadable and
not "useful text help"), it's included with a short, dedicated notice
(`renderPlaygroundTerminalNotice()`) explaining the page is web-only and
listing the real routes it compares. This keeps all six routes
consistently content-negotiated at the HTTP layer, which is simpler to
reason about and test than a special-cased exception.

### What was deliberately not built

Per the mission statement's explicit constraints: no database, no Docker,
no authentication, no AI, no scraping pipeline, no external service call.
`/explore`'s "search" is an in-memory `Array.filter` over the same fixture
data the repository already serves (via `getExploreContent()`); nothing
new was added to `ContentRepository` beyond what Phase 01.1 already
defined (`getStats()`/`getResources()`) — the dashboard's category
breakdown and the explore filters are both computed from `getResources()`
in `content.service.ts`, not from new repository methods, since the
underlying data access pattern didn't change, only how the application
layer shapes it for different views.

