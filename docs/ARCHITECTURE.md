# DUALIS — Architecture (Phase 02–06)

Updated for the integrated Phase 02–06 build (visual system, six public
routes, extended terminal/HTTP plumbing). Phase 01.1's feature-based
modular structure is preserved and extended, not replaced — see
`docs/DECISIONS.md` for why each boundary exists and
`docs/PHASE_02_06_REPORT.md` for build evidence. Earlier phase reports
(`docs/PHASE_01_REPORT.md`, `docs/PHASE_01_1_REPORT.md`) remain accurate
for their own scope.

## Goal

One application, two representations, one source of truth — now across
six public routes instead of two. The same public GET/HEAD request is
answered either as normal HTML (browser) or as readable, ≤80-column UTF-8
plain text (`curl`), from the exact same underlying data, for:

| Route | Purpose |
|---|---|
| `/` | Home: tagline, demo stats, demo resources |
| `/dashboard` | Aggregated summary: stats, a real category breakdown, the real route overview |
| `/explore` | Searchable/filterable resource list (`?q=`, `?category=`) |
| `/explore/[id]` | Resource detail; a real 404 for an unknown id |
| `/help` | Documentation with copyable curl commands |
| `/playground` | Web-only side-by-side browser/terminal comparison |

## Source layout

```
src/
  app/                                   Next.js App Router: routes, layout, CSS.
                                          Thin entrypoints only — no business logic.
    page.tsx                             Home
    dashboard/page.tsx                   Dashboard
    explore/page.tsx                     Explore (list, search, filter via searchParams)
    explore/[id]/page.tsx                Explore detail (notFound() for unknown id)
    help/page.tsx                        Help
    playground/page.tsx                  Playground (iframe + real terminal text, by ?route=)
    layout.tsx, globals.css
    terminal-response/[[...path]]/route.ts   Thin adapter: wires platform/http's
                                              generic response helpers to the
                                              feature's dispatch registry.

  modules/
    content/                             The one feature this app has today.
      content.models.ts                  DOMAIN: zod schemas + inferred types
                                          (DemoStat, DemoResource, CurlExample,
                                          NavLink, RouteInfo, HomeContent,
                                          HelpContent, DashboardContent,
                                          ExploreContent, ExploreDetailContent,
                                          PlaygroundRoute). No imports except zod.
      content.repository.ts              DOMAIN: the `ContentRepository`
                                          contract — an interface, nothing else.
      content.repository.in-memory.ts    INFRASTRUCTURE: the only concrete
                                          implementation, validates fixtures
                                          with the zod schemas.
      content.fixtures.ts                INFRASTRUCTURE: raw demo data, incl.
                                          ROUTE_OVERVIEW (real route metadata).
      composition.ts                     COMPOSITION: the one file that wires
                                          the concrete repository to the
                                          contract. No DI framework — just an
                                          exported, typed singleton.
      content.service.ts                 APPLICATION: getHomeContent(),
                                          getHelpContent(), getDashboardContent(),
                                          getExploreContent(), getExploreDetailContent(),
                                          getNavLinks() — the shared view models
                                          every page and renderer consumes.
                                          Never imports terminal presentation.
      terminal/
        blocks.ts                        PRESENTATION (terminal): feature-
        registry.ts                        specific text blocks; the path-key
        playground-routes.ts                dispatch resolver (handles the
        renderers/                          dynamic explore/:id family too);
          home.ts, help.ts,                 the Playground-only helper that
          dashboard.ts, explore.ts,          composes application + terminal
          explore-detail.ts                 presentation (the one place that's
                                             allowed to do both); and the five
                                             full-page terminal renderers.

  platform/                              Reusable, feature-agnostic.
    http/
      client-detector.ts                 Pure HTTP content-negotiation logic.
      terminal-routes.ts                 TERMINAL_PATHS allowlist (incl. the
                                          one dynamic "/explore/:id" pattern)
                                          + path helpers.
      terminal-response.ts               Generic terminal response headers/404 body.
    terminal/
      text.ts, layout.ts                 The reusable text-formatting engine
                                          (unchanged since Phase 01).

  shared/
    ui/                                  Generic React UI, no feature knowledge.
      Badge.tsx, CodeBlock.tsx, CopyButton.tsx, Section.tsx,
      SiteHeader.tsx, SiteFooter.tsx, cn.ts

  proxy.ts                               Next's Proxy convention. Thin: calls
                                          platform/http, no data fetching.
                                          config.matcher now lists all six
                                          routes (one dynamic pattern).

tests/
  unit/                                  Mirrors the src/ layout above, plus:
    architecture.test.ts                 Gate D: import-graph/layer/route-
                                          registry checks against the real
                                          src/ tree, with negative fixtures
                                          (now also covering the dynamic
                                          explore/:id dispatch and the
                                          application-must-not-depend-on-
                                          terminal-presentation rule).
  integration/verify-http.mjs            Real-server HTTP verification,
                                          now covering all six routes.
  e2e/pages.spec.ts                      Playwright, desktop + mobile,
                                          now covering search/filter,
                                          detail 404, Playground tab
                                          switching, and the mobile menu.

scripts/
  check-architecture.mjs                 Pure, AST-based (TypeScript compiler
                                          API) checker functions — reused by
                                          both the CLI and the Vitest test.
  run-architecture-check.mjs             `npm run check:architecture` CLI.
```

No `presentation/web/` subdirectory was created under `modules/content/`:
every page under `app/` is already thin (reads a view model, renders it
with `shared/ui` components) and Next.js requires them to live under
`app/` anyway. See `docs/DECISIONS.md` for the full reasoning.

## Dependency direction (enforced by `tests/unit/architecture.test.ts`)

```
          shared/ui   platform/terminal   platform/http
             ▲               ▲                  ▲
             │               │                  │
          app/*  ───────────────────────────────┘
             │
             ▼
  modules/content/terminal/* (presentation) ──┐
             │                                 │ (Playground only: the one place
             ▼                                 │  presentation composes BOTH)
  modules/content/content.service.ts (application)
             │
             ▼
  modules/content/composition.ts  ──▶  modules/content/content.repository.in-memory.ts (infrastructure)
             │                                      │
             ▼                                      ▼
  modules/content/content.repository.ts (domain, the CONTRACT)   content.fixtures.ts
             ▲                                                    (static data, read
             │                                                     directly by both
  modules/content/content.models.ts (domain)                      application and
                                                                    infrastructure)
```

Rules, each backed by a real test case (positive: runs against the actual
`src/` graph; negative: a small in-memory fixture demonstrating the check
catches a real violation):

- **Domain** (`content.models.ts`, `content.repository.ts`) depends on
  nothing but `zod` and itself — never infrastructure, application,
  presentation, React, or Next.
- **Application** (`content.service.ts`) depends on the domain contract and
  may read static fixture data directly, but never the *concrete*
  repository implementation (only `composition.ts` does that) and never
  terminal presentation. The Playground page needs both a view model and
  rendered terminal text for the same route; that composition lives in
  `modules/content/terminal/playground-routes.ts` (a presentation-layer
  file, allowed to depend on both), not in `content.service.ts`.
- **Platform** (`platform/http/*`, `platform/terminal/*`) never depends on
  anything under `modules/` or `app/`, and never imports React or Next.
- **Shared UI** (`shared/ui/*`) never depends on anything under `modules/`.
- `app/*` and `proxy.ts` are the framework-boundary adapters and may depend
  on anything (that's their job).

## Request flow

```
Request to one of the six routes (one is dynamic: /explore/<id>)
        │
        ▼
  src/proxy.ts  (Next.js "Proxy")
  calls platform/http/{client-detector,terminal-routes}.ts
        │
        ├─ not GET/HEAD, or path not in TERMINAL_PATHS ──▶ NextResponse.next() (untouched)
        │
        ├─ client negotiation says "wants HTML" ──▶ NextResponse.next()
        │                                             + Cache-Control: no-store
        │
        └─ client negotiation says "wants terminal text" ──▶ NextResponse.rewrite(
                                                                 /terminal-response/<same path>
                                                                 (query string preserved)
                                                               )
                                                                     │
                                                                     ▼
                                              src/app/terminal-response/[[...path]]/route.ts
                                              (thin adapter: platform/http/terminal-response.ts
                                               headers + modules/content/terminal/registry.ts
                                               dispatch, forwarding ?q=/?category= for /explore)
```

The public URL never changes for any of the six routes — no redirect, no
separate terminal domain/path. `proxy.ts`'s `config.matcher` is a literal
array (Next's static-analysis requirement for Proxy) listing all six
patterns, including the one dynamic `"/explore/:id"`; its agreement with
`platform/http/terminal-routes.ts`'s `TERMINAL_PATHS` and with
`modules/content/terminal/registry.ts`'s `CONTENT_TERMINAL_KEYS` is
asserted by `tests/unit/architecture.test.ts` — and the dynamic case's
actual *behavior* (not just its name in a list) is exercised directly
against `resolveContentTerminalText("explore/<real-id>", ...)` in the same
test file.

`/playground` is deliberately **not** rewritten to a React-rendered HTML
blob for curl: it has its own short, honest terminal notice
(`renderPlaygroundTerminalNotice()`) explaining it's a web-only comparison
tool and pointing to the real terminal routes it compares — "useful text
help," per the brief, rather than a disguised or unhelpful response.

## Terminal rendering engine

Unchanged since Phase 01: `platform/terminal/{text,layout}.ts` are the
reusable primitives. `modules/content/terminal/blocks.ts` gained
`categoryBreakdownTable()`, `routesTable()`, and `exploreSummaryLine()` for
the new pages, built from the *same* generic `table()`/`alignedList()`/
`paragraph()` primitives — no new engine primitives were needed.

## Web foundation

See `docs/DESIGN_SYSTEM.md` for the full token/typography/spacing spec and
`docs/PHASE_02_06_REPORT.md` for screenshots. `shared/ui/SiteHeader.tsx`
(with a real, keyboard-accessible mobile menu) and `SiteFooter.tsx` are new
and used by all six pages, replacing the per-page inline header/footer
markup Phase 01 had. UI copy is French from this phase onward (see
`docs/DECISIONS.md` for the specific, bounded set of pre-existing test
assertions this required updating).

## Testing layout

- `tests/unit/` mirrors `src/`'s layout, plus `architecture.test.ts` at the
  top level.
- `tests/integration/verify-http.mjs` covers all six routes: status,
  headers, width, search/filter query parameters, the dynamic detail
  route's 200 and 404 cases in both representations, Playground's
  web/terminal split, and that static assets are never touched by the
  proxy.
- `tests/e2e/pages.spec.ts` covers all six routes plus the mobile menu,
  keyboard focus, and real interaction (clicking filter chips, submitting
  the search form, switching Playground tabs) — not just that a page
  loads.
