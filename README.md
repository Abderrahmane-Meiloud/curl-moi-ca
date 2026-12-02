# DUALIS

DUALIS is one application with two representations and one source of truth.
A browser and `curl` requesting the **exact same public URL** get the same
underlying content — the browser gets normal HTML, `curl` gets readable
UTF-8 plain text wrapped to at most 80 display columns.

**Phase 01** built the foundation. **Phase 01.1** restructured the codebase
into a feature-based modular architecture without changing any public
behavior. **Phases 02–06** added a warm editorial visual system, four new
public routes, and extended the full verification suite accordingly — see
`docs/PHASE_02_06_REPORT.md` for build evidence. Everything on these pages
is explicitly labeled **demo data** — the national competition topic and
final judging criteria are not known yet, so no real/final content is
included, and this is **not** a claim of submission readiness. See
`docs/DECISIONS.md` for design decisions vs. explicit requirements and
`docs/DESIGN_SYSTEM.md` for the visual system.

## Requirements

- Node.js (tested with v26.13.1; Next.js 16 requires `>=20.9.0`)
- npm
- Windows `curl.exe` (built into modern Windows; used for HTTP verification)

## Setup (Windows)

The project root is `C:\Nuit de linfo\dualis` (note the space in the path —
always quote it in PowerShell/cmd).

```powershell
cd "C:\Nuit de linfo\dualis"
npm install
```

## Running locally

```powershell
# Development server
npm run dev

# OR: production build + start (recommended for verifying HTTP behavior —
# content negotiation and caching should always be checked in production
# mode, not dev mode)
npm run build
npm start
```

By default the server listens on port 3000. Adjust the port with
`npm start -- -p <port>` if 3000 is busy.

```powershell
# The standard jury command: same-URL check with a 10s timeout
curl.exe -sL --max-time 10 http://localhost:3000/
```

## Trying it yourself

With the server running on port 3000:

```powershell
# Terminal (plain text) representation of the home page
curl.exe -sS --max-time 10 http://localhost:3000/

# Terminal representation of the help page, with response headers
curl.exe -sS -D - --max-time 10 http://localhost:3000/help

# Force the HTML representation explicitly, even for a script
curl.exe -sS -H "Accept: text/html" -A "Mozilla/5.0" --max-time 10 http://localhost:3000/

# HEAD request — headers only, no body
curl.exe -sS -I --max-time 10 http://localhost:3000/

# Dashboard and a filtered Explore search, in plain text
curl.exe -sS --max-time 10 http://localhost:3000/dashboard
curl.exe -sS --max-time 10 "http://localhost:3000/explore?category=Design"

# A resource detail page, and the real 404 for an unknown one
curl.exe -sS --max-time 10 http://localhost:3000/explore/negotiation
curl.exe -sS -D - --max-time 10 http://localhost:3000/explore/does-not-exist
```

Or open any of the routes below in a regular browser.

## Route behavior

| Route | Browser (HTML) | curl / `Accept: text/plain` (terminal text) |
| --- | --- | --- |
| `/` | Home: tagline, demo stats, demo resources | Same content, ≤80 cols |
| `/dashboard` | Aggregated stats, real category breakdown, real route overview | Same content as three tables |
| `/explore` | Searchable/filterable resource list (`?q=`, `?category=`) | Same list, same query params honored |
| `/explore/[id]` | Resource detail; real `404` for an unknown id | Same detail; real `404` body for an unknown id |
| `/help` | Documentation with copyable curl commands | Same commands, plain text |
| `/playground` | Web-only side-by-side browser/terminal comparison (`?route=`) | A short, honest "this page is web-only" notice |
| anything else | Next.js's standard `404` page | Same standard `404` (not a disguised success page) |

Content negotiation happens on the **same public URL** via an internal
rewrite (`src/proxy.ts` → `src/app/terminal-response/[[...path]]/route.ts`,
calling into `src/platform/http/*`). There is no redirect and no separate
terminal subdomain/path exposed to the client. See `docs/ARCHITECTURE.md`
for how detection and rewriting work (including the one dynamic
`/explore/:id` pattern), and `docs/DECISIONS.md` for the exact negotiation
precedence rules.

## Verification scripts

```powershell
npm run lint               # ESLint (explicit CLI, not `next lint`)
npm run typecheck          # tsc --noEmit
npm run check:architecture # AST-based import-graph / layer-dependency / route-registry checks
npm test                   # Vitest unit tests (negotiation, engine, services, renderers, registry, architecture)
npm run coverage           # Vitest unit tests with v8 coverage
npm run test:e2e           # Playwright browser tests (desktop + mobile, incl. search/filter/mobile-menu)
npm run verify:http        # Builds nothing itself — starts a real `next start`
                            # server, drives it with real curl.exe, and checks
                            # status/headers/width/cache-contamination/etc.
                            # across all six routes.
npm run build               # Production build
npm start                    # Production server
```

`npm run verify:http` and `npm run test:e2e` each start and stop only
their own server; they never touch another process. See
`docs/PHASE_02_06_REPORT.md` for full run outputs and counts.

## Architecture (summary)

```
src/
  app/                              Next.js App Router pages (one per route above) +
                                     the internal terminal route handler. Thin
                                     entrypoints only — no business logic.
  modules/content/                  The one feature this app has today:
    content.models.ts                 domain: zod schemas + types
    content.repository.ts             domain: the repository CONTRACT (interface only)
    content.repository.in-memory.ts   infrastructure: the only concrete implementation
    content.fixtures.ts               infrastructure: the single source of truth for demo data
    composition.ts                    the one file that wires the concrete repo to the contract
    content.service.ts                application: shared view-model builders for every page
    terminal/                         feature-specific text blocks, dispatch registry
                                       (incl. the dynamic explore/:id family), the
                                       Playground's browser+terminal composer, and
                                       the five full-page terminal renderers
  platform/                          Reusable, feature-agnostic:
    http/client-detector.ts            pure, unit-tested HTTP content-negotiation logic
    http/terminal-routes.ts            the allowlist of paths with a terminal representation
    http/terminal-response.ts          generic terminal response headers / 404 body
    terminal/{text,layout}.ts          low-level text formatting primitives (wrap, pad, table, …)
  shared/ui/                         Generic React UI: Badge, CodeBlock, CopyButton,
                                     Section, SiteHeader (incl. mobile menu), SiteFooter
  proxy.ts                          Next.js Proxy — thin, calls platform/http
tests/unit/                         Vitest unit tests, mirrors src/ layout, + architecture.test.ts
tests/integration/                  Real-server HTTP verification script (all 6 routes)
tests/e2e/                          Playwright browser tests (all 6 routes + mobile menu)
scripts/                            AST-based architecture checker (check:architecture)
```

Full details in `docs/ARCHITECTURE.md`; every structural and content
decision (including the French-translation scope and exactly which
pre-existing test assertions it touched) is in `docs/DECISIONS.md`.

## Deployment note (not performed)

No deployment was performed, per scope. If/when deploying, this app needs a
**Node.js-capable host** (it uses `proxy.ts`/Proxy, dynamic routes, and
Route Handlers — none of which work with Next's static export). A
conventional approach: `npm run build` produces a standard `.next` build;
run it with `npm start` behind a reverse proxy on any Node host (a VM, a
container, or a Node-targeting PaaS), or adapt via Next's own
platform-specific adapter docs for a non-Vercel Node host. Whichever host
is chosen, re-run `npm run verify:http` (pointed at the deployed URL,
adjusting `baseUrl`) before trusting any timing claim — local timing here
does not prove remote/deployed performance.

## Limitations (explicit, current scope)

- No database, authentication, external API, AI, scraping pipeline, or
  xterm emulation — all explicitly out of scope. The `ContentRepository`
  interface exists specifically so a real store can be added later without
  touching services or renderers.
- All demo statistics/resources/route descriptions are placeholders or
  genuinely-derived-from-this-app's-own-structure data, clearly labeled as
  demo content throughout.
- `/playground` is intentionally web-only; curl gets a short explanatory
  notice rather than the interactive page's raw HTML.
- Response-time verification in this repo is local-only; any deployment's
  10s completion requirement applies to that deployed environment, which
  this repo does not test.
- This is **not** a statement of competition submission readiness: the
  national topic and final judging criteria are unpublished, and no rules
  have been confirmed to permit this specific pre-event work.
