# curl-moi ça

One application, two representations, one source of truth. A browser and
`curl`, requesting the **exact same public URL**, get the same underlying
content — the browser gets normal HTML, `curl` gets readable UTF-8 plain
text wrapped to at most 80 display columns.

## Challenge objective

Built for the **Nuit de l'Info 2026** challenge "curl-moi ça," organized by
Othila Academy: serve one coherent application whose content negotiates
between a browser-rendered page and a terminal-readable plain-text
response, on the same route, with no redirect and no separate terminal
subdomain or path. This is **not** a claim of final competition submission
readiness — the national topic and official judging criteria are set by
the organizer and are out of this repository's control.

## Features

- Six public routes (`/`, `/dashboard`, `/explore`, `/explore/[id]`,
  `/help`, `/playground`), each served as HTML to a browser and as plain
  text to `curl`, from the exact same data.
- HTTP content negotiation on the Accept header and User-Agent, with
  explicit precedence rules (see `docs/DECISIONS.md`) — not a naive
  User-Agent sniff.
- A searchable, filterable resource catalogue (`/explore?q=&category=`)
  and a resource detail page with a real 404 for unknown ids.
- A terminal rendering engine (wrapping, tables, aligned lists, ANSI
  color with a `?color=never` escape hatch) that stays within 80 display
  columns on every page.
- A warm editorial visual system with an accessible color palette (WCAG AA
  verified — see `docs/DESIGN_SYSTEM.md`), a keyboard-accessible mobile
  menu, and reduced-motion support.
- A `/playground` page comparing the real browser and terminal renders of
  the same route side by side.
- An AST-based architecture checker enforcing the module-layer boundaries
  described in `docs/ARCHITECTURE.md`.

## Technology stack

- **Next.js 16** (App Router, Proxy, Route Handlers), **React 19**,
  **TypeScript** (strict mode)
- **Tailwind CSS v4** with CSS-variable design tokens
- **GSAP** (+ ScrollTrigger, SplitText) for the home page's hero animation
  system — headline reveal, staggered entrances, a floating + mouse-parallax
  logo, a magnetic CTA, a pointer-following spotlight, animated stat
  counters, and scroll-triggered + 3D-tilt card reveals (all touch-safe and
  reduced-motion aware; see `docs/DECISIONS.md` §19)
- **zod** for fixture/content schema validation
- **Vitest** (unit), **Playwright** (end-to-end), a custom HTTP
  integration script driving the real system `curl` binary
- **ESLint**, **Prettier**

## Installation

Requirements:

- Node.js (tested with v26.13.1; Next.js 16 requires `>=20.9.0`)
- npm
- `curl` (used for HTTP verification; `curl.exe` is built into Windows 10+). The runner picks `curl.exe` on Windows and `curl` elsewhere; set `CURL_BIN` to override. Only Windows has been exercised so far — Linux/macOS are expected to work but are **not yet verified**.

```powershell
cd "C:\Nuit de linfo\curl-moi-ca"
npm install
```

## Startup commands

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

## Terminal usage

With the server running on port 3000:

```sh
# Terminal (plain text) representation of the home page
curl -sS --max-time 10 http://localhost:3000/

# Terminal representation of the help page, with response headers
curl -sS -D - --max-time 10 http://localhost:3000/help

# Force the HTML representation explicitly, even for a script
curl -sS -H "Accept: text/html" -A "Mozilla/5.0" --max-time 10 http://localhost:3000/

# HEAD request — headers only, no body
curl -sS -I --max-time 10 http://localhost:3000/

# Dashboard and a filtered Explore search, in plain text
curl -sS --max-time 10 http://localhost:3000/dashboard
curl -sS --max-time 10 "http://localhost:3000/explore?category=Design"

# A resource detail page, and the real 404 for an unknown one
curl -sS --max-time 10 http://localhost:3000/explore/negotiation
curl -sS -D - --max-time 10 http://localhost:3000/explore/does-not-exist

# Plain text with no ANSI escape sequences (redirected or captured output)
curl -sS "http://localhost:3000/?color=never" > home.txt
```

**Windows:** in Windows PowerShell 5.1, `curl` is an alias of `Invoke-WebRequest`;
use `curl.exe` instead (same arguments). `cmd.exe` and PowerShell 7 run `curl` directly.

**Colors:** terminal output is colored with ANSI escape codes by default. An HTTP
server cannot know whether a client's output is a terminal or a redirected file, so
there is no automatic detection: append `?color=never` to any URL to get plain text
when redirecting, piping or capturing output.

Or open any of the routes below in a regular browser.

### Route behavior

| Route | Browser (HTML) | curl / `Accept: text/plain` (terminal text) |
| --- | --- | --- |
| `/` | Home: tagline, key figures, resources | Same content, ≤80 cols |
| `/dashboard` | Aggregated stats, real category breakdown, real route overview | Same content as three tables |
| `/explore` | Searchable/filterable resource list (`?q=`, `?category=`) | Same list, same query params honored |
| `/explore/[id]` | Resource detail; real `404` for an unknown id | Same detail; real `404` body for an unknown id |
| `/help` | Documentation with copyable curl commands | Same commands, plain text |
| `/playground` | Web-only side-by-side browser/terminal comparison (`?route=`) | A short, honest "this page is web-only" notice |
| anything else | Next.js's standard HTML `404` page | A genuine `404` as `text/plain; charset=utf-8` (never HTML). Static-asset paths such as `/favicon.ico` keep the framework's own behavior |

Content negotiation happens on the **same public URL** via an internal
rewrite (`src/proxy.ts` → `src/app/terminal-response/[[...path]]/route.ts`,
calling into `src/platform/http/*`). There is no redirect and no separate
terminal subdomain/path exposed to the client. See `docs/ARCHITECTURE.md`
for how detection and rewriting work (including the one dynamic
`/explore/:id` pattern), and `docs/DECISIONS.md` for the exact negotiation
precedence rules.

## Testing

```powershell
npm run lint               # ESLint (explicit CLI, not `next lint`)
npm run typecheck          # tsc --noEmit
npm run check:architecture # AST-based import-graph / layer-dependency / route-registry checks
npm test                   # Vitest unit tests (negotiation, engine, services, renderers, registry, architecture)
npm run coverage           # Vitest unit tests with v8 coverage
npm run test:e2e           # Playwright browser tests (desktop + mobile, incl.
                           # search/filter/mobile-menu and the home hero's
                           # GSAP animations, both normal and reduced-motion)
npm run verify:http        # Builds nothing itself — starts a real `next start`
                            # server, drives it with the real curl binary, and checks
                            # status/headers/width/cache-contamination/etc.
                            # across all six routes.
```

`npm run verify:http` and `npm run test:e2e` each start and stop only
their own server; they never touch another process.

## Architecture overview

```
src/
  app/                              Next.js App Router pages (one per route above) +
                                     the internal terminal route handler. Thin
                                     entrypoints only — no business logic.
  modules/content/                  The one feature this app has today:
    content.models.ts                 domain: zod schemas + types
    content.repository.ts             domain: the repository CONTRACT (interface only)
    content.repository.in-memory.ts   infrastructure: the only concrete implementation
    content.fixtures.ts               infrastructure: the single source of truth for content data
    composition.ts                    the one file that wires the concrete repo to the contract
    routes.ts                         the single typed catalog of public page routes
    curl-command.ts                   builds the copyable `curl` commands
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
  shared/ui/                         Generic React UI: CodeBlock, CopyButton,
                                     Section, SiteHeader (incl. mobile menu), SiteFooter,
                                     and the GSAP hero-animation components
                                     (HeroHeadline, HeroReveal, HeroLogo,
                                     HeroSpotlight, MagneticButton, StatCounter,
                                     ScrollReveal, TiltCard, gsap-client.ts)
  proxy.ts                          Next.js Proxy — thin, calls platform/http
tests/unit/                         Vitest unit tests, mirrors src/ layout, + architecture.test.ts
tests/integration/                  Real-server HTTP verification script (all 6 routes)
tests/e2e/                          Playwright browser tests (all 6 routes + mobile menu)
scripts/                            AST-based architecture checker (check:architecture)
```

Full details in `docs/ARCHITECTURE.md`; design rationale and empirical
framework findings are in `docs/DECISIONS.md`; the token system is in
`docs/DESIGN_SYSTEM.md`.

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
- All statistics/resources/route descriptions are placeholders or
  genuinely-derived-from-this-app's-own-structure data.
- `/playground` is intentionally web-only; curl gets a short explanatory
  notice rather than the interactive page's raw HTML.
- Response-time verification in this repo is local-only; any deployment's
  10s completion requirement applies to that deployed environment, which
  this repo does not test.
- This is **not** a statement of competition submission readiness: the
  national topic and final judging criteria are set by the organizer and
  are unpublished as of this writing.

## Team information

- **Participating team:** LET'S CODE
- **Institution:** SupNum — Institut Supérieur du Numérique, Mauritania
- **Competition:** Nuit de l'Info 2026
- **Challenge:** curl-moi ça
- **Challenge organizer (not a team member):** Othila Academy

**Branding note:** `public/othila-logo.png` (also used as the app favicon)
is Othila Academy's own logo, shown here to credit the challenge
organizer. **Authorization status: pending** — no documented permission
from Othila Academy for this specific use is on file in this repository.
Confirm or obtain that permission before any public/competition
submission; otherwise replace the asset.
"# curl-moi-ca" 
