# DUALIS — Phase 02–06 Report

Date: 2026-12-01
Workspace: `C:\Nuit de linfo\dualis`

Integrated build per `PROMPT_DUALIS_COMPLETION.md`. This report records
what was actually run and observed. See `docs/ARCHITECTURE.md` for the
updated structure, `docs/DECISIONS.md` for the reasoning behind every
decision (including the exact, bounded list of pre-existing test
assertions the French translation required updating), and
`docs/DESIGN_SYSTEM.md` for the visual system spec.

**This report is not a statement of competition submission readiness.**
The national topic and final judging criteria are unpublished, and no
rules have been confirmed to permit this specific pre-event work (see
"Competition-rules gate" below). Everything here is generic, reusable
preparation with original DUALIS branding and explicitly-labeled demo
content.

## Gate 0 — baseline, protected

```
$ git status
fatal: not a git repository (or any of the parent directories): .git
```

No git repository existed before this phase (re-confirmed; same as Phase
01.1). Baseline observed by actually running every script, not assumed:

| Check | Result |
|---|---|
| `npm run typecheck` | PASS |
| `npm run lint` | PASS |
| `npm run check:architecture` | PASS — 0 cycles, 0 violations, 25 files |
| `npm test` | **75/75** (matches the brief's expected baseline exactly) |
| `npm run build` | PASS — routes: `ƒ /`, `○ /_not-found`, `ƒ /help`, `ƒ /terminal-response/[[...path]]`, `ƒ Proxy` |
| `npm run verify:http` | **19/19** |
| `npm run test:e2e` | **8/8** |

A checkpoint, `.phase02-06-checkpoint/`, was taken immediately after (full
copy of `src/`, `tests/`, `docs/`, root configs — same mechanism as
`docs/PHASE_01_1_REPORT.md`'s `.phase01-backup/`, excluded from
TypeScript/ESLint/Prettier/git), before any code change in this phase.
`.phase01-backup/` itself was left untouched.

### Competition-rules gate

No published rules were available to confirm pre-event work is permitted,
and the brief explicitly forbids inventing the national topic. Work in
this phase stayed strictly generic/reusable: original DUALIS branding,
explicitly-labeled demo content, no invented subject, no deployment, no
submission claim anywhere in the app or these docs.

## Phase 02 — visual system

`https://othila-academy.com` was fetched for structural inspection (see
`docs/DECISIONS.md` for the full account). The fetch succeeded (HTTP 200,
real server-rendered HTML) but the available fetch tool converts pages to
Markdown, stripping all CSS — **no exact color/font/radius/shadow value
could be read from the live site**, disclosed honestly rather than
guessed. Page *structure* (hero + stat row, audience cards, filter chips +
card grid, 3-step process, trainer profile, social proof, FAQ) was
recorded and used as layout inspiration only.

Colors actually implemented are the brief's own estimates
(`#351306`, `#65260F`, `#FF6534`, `#F4EDEA`, `#FCF8F4`, `#FFFFFF`), used
directly for the hero gradient and most surfaces, with one computed
adjustment: `#FF6534` measures ~2.6:1 as text on the cream background
(fails WCAG AA) and ~2.9:1 with white text on top of it, so it is kept
**verbatim** as a background-only token (`--color-accent-vivid`, paired
with dark-ink text at ~5.7:1 contrast) and a separately-derived, darker,
text-safe `--color-accent` (`#A8390F`, ~5.6:1) is used anywhere accent is
text. Full token table, typography, spacing/grid/breakpoint spec, focus
and reduced-motion rules, and a component-states table are in
`docs/DESIGN_SYSTEM.md`.

Screenshots (real Chromium, desktop + mobile, full-page) for all six
routes are in `docs/evidence/phase02-06/`:
`{home,dashboard,explore,explore-negotiation,playground,help}-{desktop,mobile}.png`.

## Phase 03 — web experience

Six routes implemented, extending the existing `modules/content` feature
(no new feature module — "extend only where real responsibilities
justify it"):

- **`/`** — unchanged behavior, restyled (hero gradient, cards, shadows).
- **`/dashboard`** — real aggregated data: stats (reused), a category
  breakdown computed from the actual resource list
  (`Array.reduce`/`.sort()` in `content.service.ts`, not fabricated), and
  a route overview (`ROUTE_OVERVIEW` fixture, cross-checked against
  `platform/http/terminal-routes.ts`'s real allowlist by
  `tests/unit/modules/content/content.service.test.ts`).
- **`/explore`** — search (`?q=`) and category filter (`?category=`), both
  plain `<form method="get">`/`<Link>` based — works with zero client JS,
  fully keyboard-accessible. Empty-state message when nothing matches.
- **`/explore/[id]`** — resource detail; `notFound()` for an unknown id
  (real Next.js 404, verified via HTTP status, not a styled "not found"
  banner on a 200 response).
- **`/help`** — unchanged behavior, restyled.
- **`/playground`** — real side-by-side comparison: a same-origin
  `<iframe>` (the actual live page) next to the actual terminal renderer's
  output in a `<pre>`, switchable via a closed `?route=` enum (home,
  dashboard, explore, help).

UI copy is French from this phase onward (nav, headings, buttons, badges,
notices) — see `docs/DECISIONS.md` for the complete rationale and the
**exact, bounded list of 4 pre-existing test files** this touched (grepped
for before making any change, not discovered by trial and error). No other
assertion in the suite referenced specific English copy.

`shared/ui/SiteHeader.tsx` (new) gives every page a real, working mobile
menu: a toggle button (`aria-expanded`, `aria-controls`) that reveals a
keyboard-navigable nav panel, verified by a dedicated Playwright test at a
390×844 viewport. `shared/ui/SiteFooter.tsx` (new) replaced six copies of
inline footer markup with one component.

## Phase 04 — terminal experience

`platform/http/terminal-routes.ts`'s `TERMINAL_PATHS` grew from
`["/", "/help"]` to `["/", "/help", "/dashboard", "/explore", "/explore/:id", "/playground"]`
— `proxy.ts`'s `config.matcher` mirrors this literal array (Next's Proxy
requires a static literal; see `docs/DECISIONS.md`), and the dynamic
`/explore/:id` pattern is matched at runtime by one bounded regex
(`/^\/explore\/([^/]+)$/` — exactly one non-empty segment).

`modules/content/terminal/registry.ts` was redesigned from a flat
`Record<string, Renderer>` (which can't represent "any `explore/<id>`")
into a `resolveContentTerminalText(key, searchParams)` function: static
keys dispatch directly; `"explore"` forwards `?q=`/`?category=` to the
*same* `getExploreContent()` the web page calls; `"explore/<id>"`
dispatches to `getExploreDetailContent()`, returning `null` (→ a real
404) for an unknown id. `/playground` gets a short, honest, dedicated
terminal notice (`renderPlaygroundTerminalNotice()`) rather than its
interactive page's raw HTML — "useful text help," not a disguised or
broken response.

All five new/changed terminal outputs were measured for the 80-column
limit with a real script (not assumed from unit tests alone):

```
/ -> max width 80
/help -> max width 80
/dashboard -> max width 80
/explore -> max width 80
/explore?category=Design -> max width 80
/explore/negotiation -> max width 80
/playground -> max width 78
```

No shell execution, no custom installed CLI, no arbitrary external fetch
anywhere in the terminal or Playground code paths.

## Phase 05 — integration and verification

Module ownership preserved and extended (platform generic, feature
presenters/data in `modules/content`, shared UI reusable, domain/
application independent of Next/React, composition at one explicit
boundary) — see `docs/ARCHITECTURE.md`'s dependency diagram. The
architecture checker (`scripts/check-architecture.mjs`,
`tests/unit/architecture.test.ts`) gained one new rule (application must
not depend on terminal presentation — needed once the Playground's
cross-cutting concern existed) with its own negative-fixture test, plus a
direct functional test of the dynamic `explore/:id` dispatch (not just a
name-list check).

### Final verification — every script, run for real in this session

```
$ npm run typecheck    → PASS
$ npm run lint         → PASS
$ npm run check:architecture
Analyzed 35 source files under src/.
PASS - no import cycles
PASS - no forbidden layer dependencies

$ npm test
 Test Files  9 passed (9)
      Tests  113 passed (113)

$ npm run coverage
Statements   : 97.91% ( 282/288 )
Branches     : 94.28% ( 165/175 )
Functions    : 98.66% ( 74/75 )
Lines        : 99.19% ( 247/249 )

$ npm run build
Route (app)
┌ ƒ /
├ ○ /_not-found
├ ƒ /dashboard
├ ƒ /explore
├ ƒ /explore/[id]
├ ƒ /help
├ ƒ /playground
└ ƒ /terminal-response/[[...path]]
ƒ Proxy (Middleware)

$ npm run verify:http
29/29 checks passed.

$ npm run test:e2e
Running 30 tests using 6 workers
  28 passed, 2 skipped (intentionally — desktop-nav-only assertions, skipped on the
  Mobile Chrome project; mobile nav behavior is covered by its own dedicated test)
```

No existing baseline assertion (51 of Phase 01's original tests, carried
through Phase 01.1 and unchanged again here) was weakened or deleted.
+38 new unit tests (113 vs. 75 baseline) cover the new content-service
functions, renderers, the registry's dynamic dispatch, and the extended
architecture rule. +1 HTTP check became +11 in `verify-http.mjs`
(dashboard, explore list/filter, explore detail found/404 in both
representations, Playground web/terminal split, and asset non-interference
— 19 baseline + 10 new = 29). +22 e2e tests (30 vs. 8 baseline) cover the
four new routes' real interactions (search, filter, 404, tab-switching)
and the mobile menu.

### Representative real `curl.exe` evidence

```
$ curl.exe -sS -D - --max-time 10 http://localhost:3100/dashboard
HTTP/1.1 200 OK
x-middleware-rewrite: /terminal-response/dashboard
Vary: rsc, next-router-state-tree, next-router-prefetch, next-router-segment-prefetch, Accept, User-Agent, Accept-Encoding
cache-control: no-store
content-type: text/plain; charset=utf-8
...

DUALIS — TABLEAU DE BORD
========================
...
ROUTES DE L'APPLICATION
=======================
+--------------------------+-------------------------+-------------------------+
| Route                    | Terminal                | Description             |
+--------------------------+-------------------------+-------------------------+
...
| /playground              | non (web uniquement)    | Comparaison côte à      |
|                          |                          | côte, focalisée sur le  |
|                          |                          | navigateur.              |
+--------------------------+-------------------------+-------------------------+
```

```
$ curl.exe -sS -D - --max-time 10 http://localhost:3100/explore/does-not-exist
HTTP/1.1 404 Not Found
content-type: text/plain; charset=utf-8
...
404 Not Found

This terminal route does not exist.
```

Full representative headers for `/` (both representations) are
unchanged from Phase 01.1 and reproduced in `docs/PHASE_01_1_REPORT.md`;
the `Vary`-header framework limitation documented there still applies
and was re-verified, unchanged, in this phase's `verify:http` run.

No orphaned server processes were left at any point (`netstat` checked
after every server-starting step in this session, including after the one
backgrounded `test:e2e` retry needed when its `webServer` start briefly
exceeded this tool's foreground timeout — the retry completed cleanly and
no duplicate process was left behind).

## Phase 06 — release readiness

### Local execution (exact commands)

```powershell
cd "C:\Nuit de linfo\dualis"
npm install
npm run build
npm start
curl.exe -sL --max-time 10 http://localhost:3000/
```

Or `npm run dev` for development. See README.md "Trying it yourself" for
the full set of copy-pasteable example commands across all six routes.

### Deployment approach (documented, not performed)

This app requires a **Node.js-capable host** — it uses Proxy
(`proxy.ts`), a dynamic route (`/explore/[id]`), and Route Handlers, none
of which are compatible with Next's static export. `npm run build`
produces a standard `.next` build runnable via `npm start` behind a
reverse proxy on any Node host (VM, container, or a Node-targeting PaaS).
No actual deployment, account change, or public hosting was performed, per
scope. Before trusting any timing claim on a real deployment, re-run
`npm run verify:http` against that deployed URL — this repo's local
timings (all sub-100ms; see the curl evidence above and in
`docs/PHASE_01_1_REPORT.md`) do not prove remote performance.

### Deliverables check

- No secrets in the repository (no `.env` files were created; none of the
  demo content requires credentials).
- No unnecessary generated files committed: `.next/`, `coverage/`,
  `playwright-report/`, `test-results/`, the two backup/checkpoint
  directories, and `node_modules/` are all gitignored (verified in
  `.gitignore`); build artifacts were cleaned after every verification run
  in this session.
- No broken internal links: every `<Link>`/`href` in the six pages points
  to one of the six real routes or `/explore/<a real id>`; the one
  external reference (`PROMPT_*.md` files) are source documents, not app
  links.
- README, `docs/ARCHITECTURE.md`, and `docs/DECISIONS.md` all updated this
  phase; `docs/DESIGN_SYSTEM.md` is new.

## File changes (by area)

```
New:
  src/app/dashboard/page.tsx
  src/app/explore/page.tsx
  src/app/explore/[id]/page.tsx
  src/app/playground/page.tsx
  src/modules/content/terminal/renderers/{dashboard,explore,explore-detail}.ts
  src/modules/content/terminal/playground-routes.ts
  src/shared/ui/{SiteHeader,SiteFooter}.tsx
  tests/unit/modules/content/playground-routes.test.ts
  docs/DESIGN_SYSTEM.md
  docs/PHASE_02_06_REPORT.md
  docs/evidence/phase02-06/*.png (12 screenshots)
  .phase02-06-checkpoint/ (rollback checkpoint, gitignored)

Changed:
  src/app/{page,help/page}.tsx (SiteHeader/Footer, hero gradient, French copy)
  src/app/globals.css (full Othila-inspired token set, hero gradient, shadow token)
  src/app/terminal-response/[[...path]]/route.ts (searchParams forwarding)
  src/proxy.ts (matcher extended to 6 patterns)
  src/platform/http/terminal-routes.ts (dynamic /explore/:id matching)
  src/modules/content/{content.models,content.fixtures,content.service}.ts
    (new view-model types; ROUTE_OVERVIEW; getDashboardContent/getExploreContent/
     getExploreDetailContent/getNavLinks; French copy throughout)
  src/modules/content/terminal/{blocks,registry}.ts (new blocks; resolver redesign)
  src/modules/content/terminal/renderers/{home,help}.ts (French section titles)
  src/shared/ui/{Badge,CopyButton}.tsx (parameterized French-default text)
  scripts/check-architecture.mjs (new application-vs-presentation rule)
  tests/unit/architecture.test.ts (new rule's negative fixture; dynamic-dispatch test)
  tests/unit/modules/content/{content.service,renderers,registry}.test.ts (extended)
  tests/unit/platform/http/terminal-routes.test.ts (dynamic-path cases)
  tests/integration/verify-http.mjs (+10 checks across the 4 new routes)
  tests/e2e/pages.spec.ts (+22 tests: new routes, filters, mobile menu, French labels)
  README.md, docs/ARCHITECTURE.md, docs/DECISIONS.md (updated for Phase 02-06)
```

### Rollback method

Same mechanism as Phase 01.1: `.phase02-06-checkpoint/` holds a complete
copy of `src/`, `tests/`, `docs/`, and root config files as they stood at
the end of Phase 01.1. To roll back, mirror
`docs/PHASE_01_1_REPORT.md`'s "Rollback method" commands, substituting
`.phase02-06-checkpoint` for `.phase01-backup`.

## Remaining risks / known limitations

- The Othila reference's exact visual values (colors, fonts, spacing,
  radii, shadows) could not be read in this session (Markdown-converting
  fetch tool) — the brief's own estimated colors were used, adjusted only
  for computed WCAG contrast. A session with raw-HTML/CSS access could
  tighten this further.
- `/playground`'s terminal notice, and the dashboard/explore pages, were
  manually curl-verified for 80-column width in this session (see Phase 04
  evidence) in addition to the automated `verify-http.mjs`/unit-test
  checks — both methods agree.
- Deployment and remote timing are explicitly out of scope and unverified,
  per the brief.
- This remains **demo/preparation work**: no national topic, no final
  judging criteria, no submission claim.

## Acceptance table

| Gate | Result |
|---|---|
| 0 — baseline observed (not assumed), matches expected 75 unit / 19 HTTP / 8 e2e | PASS |
| 0 — checkpoint created before any change; `.phase01-backup` untouched | PASS |
| Competition-rules gate — no invented topic, no submission claim | PASS |
| 02 — reference inspected (structurally; CSS unavailable, disclosed) | PASS |
| 02 — warm editorial system implemented, documented, contrast-checked | PASS |
| 03 — six coherent, functional routes; French UI; real search/filter/mobile-menu | PASS |
| 04 — terminal extended for all new routes incl. one dynamic route; ≤80 cols | PASS |
| 04 — Playground: real comparison, no arbitrary execution | PASS |
| 05 — architecture boundaries preserved and extended, with new tests | PASS |
| 05 — full baseline + new checks all green, nothing weakened | PASS — 113/113 unit, 29/29 HTTP, 28/28 e2e (2 intentionally skipped) |
| 06 — production build, real curl + browser evidence, exact local commands | PASS |
| 06 — deployment approach documented, not performed | PASS |
| 06 — docs updated, report written with real evidence | PASS |

All gates passed; none failed or were blocked. Per the brief, **stopping
after this report**. Phase 02 of any future national-topic-specific
implementation was not started, and this build does not claim final
competition-submission compliance.
