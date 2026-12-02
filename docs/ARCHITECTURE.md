# curl-moi ça — Architecture

See `docs/DECISIONS.md` for why each boundary exists and `docs/DESIGN_SYSTEM.md`
for the visual/token system.

## Goal

One application, two representations, one source of truth, across six
public routes. The same public GET/HEAD request is answered either as
normal HTML (browser) or as readable, ≤80-column UTF-8 plain text (`curl`),
from the exact same underlying data:

| Route | Purpose |
| --- | --- |
| `/` | Home: tagline, key figures, resources |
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
      content.models.ts                  DOMAIN: view-model types, plus zod
                                          schemas only for data parsed at runtime
                                          (ResourceItem, NavLink). No imports
                                          except zod.
      content.repository.ts              DOMAIN: the `ContentRepository`
                                          contract — an interface, nothing else.
      content.repository.in-memory.ts    INFRASTRUCTURE: the only concrete
                                          implementation, validates fixtures
                                          with the zod schemas.
      content.fixtures.ts                INFRASTRUCTURE: raw content data, incl.
                                          ROUTE_OVERVIEW (derived from routes.ts).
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
        renderers/                          dispatch resolver (catalog-driven,
          home.ts, help.ts,                 handles explore/[id] too); and the
          dashboard.ts, explore.ts,          six page renderers (the Playground
          explore-detail.ts, playground.ts   one is a short web-only notice).

  platform/                              Reusable, feature-agnostic.
    http/
      client-detector.ts                 Pure HTTP content-negotiation logic.
      terminal-routes.ts                 matchRoutePattern / isTerminalPath (patterns passed in; incl. the
                                          one dynamic "/explore/:id" pattern)
                                          + path helpers.
      terminal-response.ts               Generic terminal response headers/404 body.
    terminal/
      text.ts, layout.ts                 The reusable text-formatting engine.

  shared/
    ui/                                  Generic React UI, no feature knowledge.
      BrandMark.tsx, CodeBlock.tsx, CopyButton.tsx, Section.tsx,
      SiteHeader.tsx, SiteFooter.tsx, cn.ts

  proxy.ts                               Next's Proxy convention. Thin: calls
                                          platform/http, no data fetching.
                                          config.matcher is a broad literal
                                          (all but /_next and the internal
                                          handler); routes come from
                                          modules/content/routes.ts.

tests/
  unit/                                  Mirrors the src/ layout above, plus:
    architecture.test.ts                 Import-graph/layer/route-registry
                                          checks against the real src/ tree,
                                          with negative fixtures (also
                                          covering the dynamic explore/:id
                                          dispatch and the application-must-
                                          not-depend-on-terminal-presentation
                                          rule).
  integration/verify-http.mjs            Real-server HTTP verification,
                                          covering all six routes.
  e2e/pages.spec.ts                      Playwright, desktop + mobile,
                                          covering search/filter, detail 404,
                                          Playground tab switching, and the
                                          mobile menu.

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
  terminal presentation. The Playground page needs rendered terminal text
  for a route; it calls the same `resolveContentTerminalText()` the real curl
  response uses, not a second dispatch, and not `content.service.ts`.
- **Platform** (`platform/http/*`, `platform/terminal/*`) never depends on
  anything under `modules/` or `app/`. `platform/terminal/*` never imports
  React or Next; `platform/http/origin.ts` is the only platform file that
  touches Next (`next/headers`).
- **Shared UI** (`shared/ui/*`) never depends on anything under `modules/`.
- `app/*` and `proxy.ts` are the framework-boundary adapters and may depend
  on anything (that's their job).

## Request flow

```
Any GET/HEAD request (six catalog routes, one dynamic: /explore/<id>)
        │
        ▼
  src/proxy.ts  (Next.js "Proxy")
  calls platform/http/{client-detector,terminal-routes}.ts
        │
        ├─ not GET/HEAD, or an unknown static-asset-looking path ──▶ NextResponse.next()
        │
        ├─ client negotiation says "wants HTML" ──▶ NextResponse.next()
        │                 (+ Cache-Control: no-store on catalog routes; an unknown
        │                  path keeps Next's normal HTML 404 for browsers)
        │
        └─ client negotiation says "wants terminal text" ──▶ NextResponse.rewrite(
                                                                 /terminal-response/<same path>
                                                                 (unknown paths too: text/plain 404)
                                                                 (query string preserved)
                                                               )
                                                                     │
                                                                     ▼
                                              src/app/terminal-response/[[...path]]/route.ts
                                              (thin adapter: platform/http/terminal-response.ts
                                               headers + modules/content/terminal/registry.ts
                                               dispatch, forwarding ?q=/?category= for /explore)
```

The public URL never changes for any route — no redirect, no separate
terminal domain/path. The six routes are declared once in
`modules/content/routes.ts` (the route catalog); `proxy.ts`, the terminal
registry (`Record<ContentRouteId, renderer>`, so a missing renderer is a
compile error), the dashboard route table, the navigation and the
playground tabs all derive from it. `proxy.ts`'s `config.matcher` is a
broad literal (Next requires a static one). `tests/unit/architecture.test.ts`
asserts the catalog matches the `src/app/**/page.tsx` files and that every
catalog route dispatches to a renderer; `tests/unit/proxy.test.ts` covers the
rewrite decisions with real `NextRequest`s.

`/playground` is deliberately **not** rewritten to a React-rendered HTML
blob for curl: it has its own short, honest terminal notice
(`renderPlaygroundText()`) explaining it's a web-only comparison
tool and pointing to the real terminal routes it compares — useful text,
rather than a disguised or unhelpful response.

## Terminal rendering engine

`platform/terminal/{text,layout}.ts` are the reusable primitives.
`modules/content/terminal/blocks.ts` builds `categoryBreakdownTable()`,
`routesTable()`, `exploreSummaryLine()`, and the other page blocks from the
same generic `table()`/`alignedList()`/`paragraph()` primitives.

## Web foundation

See `docs/DESIGN_SYSTEM.md` for the full token/typography/spacing spec.
`shared/ui/SiteHeader.tsx` (with a real, keyboard-accessible mobile menu)
and `SiteFooter.tsx` are used by all six pages.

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

## Integrating the national topic

**Stable infrastructure — extend, don't rewrite:** `platform/http/*`
(negotiation, route matching, origin validation, terminal headers/404),
`platform/terminal/*` (width, sanitizing, layout primitives, ANSI),
`proxy.ts`, `app/terminal-response/`, `shared/ui/*`, `app/globals.css` design
tokens, `scripts/check-architecture.mjs` and the test/verification tooling.
`platform/terminal/ansi.ts` holds the brand palette (three colors); change
it only for a deliberate re-theme.

**Expected to change — the feature module `modules/content/`:**

| You want to… | Edit |
| --- | --- |
| Replace the data | `content.fixtures.ts` (`RESOURCES`, copy, curl examples). Resource fields: `content.models.ts` (`ResourceItemSchema`) |
| Define new models | `content.models.ts` (plain interfaces; add a zod schema only if the data is parsed at runtime) |
| Add business logic | `content.service.ts` — the single place that builds view models for **both** web and terminal (search/filter lives in `getExploreContent`) |
| Use another store | implement `ContentRepository` (`content.repository.ts`); switch it in `composition.ts` only. Widen the interface (e.g. `findById`, `search`) when a real store needs it |
| Add a page | 1) entry in `routes.ts` (`CONTENT_ROUTES`: path, label, `terminal: "full" \| "notice"`, nav order); 2) `src/app/<path>/page.tsx` calling the service; 3) `terminal/renderers/<name>.ts` composing `terminal/blocks.ts`/`platform/terminal/layout` primitives; 4) register it in `RENDERERS` in `terminal/registry.ts` (typed — omission is a compile error). `proxy.ts`, the dashboard route table, navigation and the 404 behavior need no change |
| Add a terminal block | `terminal/blocks.ts` (feature-specific) or `platform/terminal/layout.ts` (generic) |
| Add a validated POST | new route handler under `src/app/`; validate with zod in the service. `proxy.ts` currently passes non-GET/HEAD through untouched, which already suits this |

**Keep one source of truth:** pages and renderers read only view models from
`content.service.ts`; never put data or business rules in a page or a
renderer. Copyable commands come from `curl-command.ts`; the app name from
`config/site.ts`.

**Verify a new feature:** `npm run typecheck && npm run lint &&
npm run check:architecture && npm test` (the architecture test fails when a
catalog route has no `page.tsx`); `npm run build && npm run verify:http`
(add checks for the new route to `tests/integration/verify-http.mjs`);
`npm run test:e2e`. Tests that assert the current dataset's wording
(`registry.test.ts`, `renderers.test.ts`, `content.service.test.ts`,
`verify-http.mjs`, `pages.spec.ts`) are the ones to update when the content
is replaced.
