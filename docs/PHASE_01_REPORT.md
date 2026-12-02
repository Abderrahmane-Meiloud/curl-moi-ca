# DUALIS — Phase 01 Verification Report

Date: 2026-12-01
Environment: Windows 11, PowerShell/Git Bash, `C:\Nuit de linfo\dualis`

This report records what was actually run and observed. See
`docs/DECISIONS.md` for the reasoning behind design choices and empirical
framework-behavior findings, and `docs/ARCHITECTURE.md` for the structural
overview.

## 0. Environment inspected first

```
$ node --version
v26.13.1
$ npm --version
11.20.0
$ git --version
git version 2.56.1.windows.1
$ curl.exe --version
curl 8.23.0 (x86_64-w64-mingw32) libcurl/8.23.0 Schannel zlib/1.3.2 brotli/1.2.1 ...
```

The working directory contained only `PROMPT_PHASE_01.md` before this
phase; it was preserved unchanged. This is **not** a git repository
(confirmed via `git status` → "not a git repository"); no repository was
initialized and nothing was pushed anywhere, per scope.

## 1. Resolved versions (exact, from `package.json` / install)

Dependencies:

- `next`: `16.4.6` (current stable; Node requirement `>=20.9.0`, satisfied
  by the installed `v26.13.1`)
- `react` / `react-dom`: `19.3.0`
- `clsx`: `^2.1.1`, `tailwind-merge`: `^3.7.2`, `lucide-react`: `^1.85.0`
- `zod`: `^4.6.7`
- `string-width`: `^9.0.0`, `wrap-ansi`: `^10.0.2`, `strip-ansi`: `^7.2.0`
- `cli-table3` was **not** added — the hand-written `table()`/`alignedList()`
  engine functions (built on `string-width`/`wrap-ansi`) already enforce the
  width guarantee without an extra dependency.

Dev dependencies:

- `typescript`: `^5`, `eslint`: `^9`, `eslint-config-next`: `16.4.6`,
  `tailwindcss`: `4.3.3`
- `vitest`: `^5.1.2`, `@vitest/coverage-v8`: `^5.1.2`, `prettier`: `^3.10.1`,
  `@playwright/test`: `^1.65.1`
- `@types/node` was bumped from the scaffold's default `^20` to `^26` to
  satisfy `vitest@5.1.2`'s peer requirement (`^22 || >=24`) and to match the
  installed Node runtime.

`package-lock.json` is present and commit-ready.

## 2. Build status

```
$ npm run build
▲ Next.js 16.4.6 (Turbopack)
✓ Compiled successfully in ~1s
✓ TypeScript finished
✓ Generating static pages (3/3)

Route (app)
┌ ƒ /
├ ○ /_not-found
├ ƒ /help
└ ƒ /terminal-response/[[...path]]

ƒ Proxy (Middleware)
```

`/`, `/help`, and the internal terminal route are all dynamic (`ƒ`), as
intended (`force-dynamic` + per-request negotiation). Build status:
**PASS**.

## 3. Static checks

```
$ npm run typecheck    → PASS, no errors
$ npm run lint          → PASS, no errors or warnings
```

## 4. Unit tests

```
$ npm test

 Test Files  4 passed (4)
      Tests  51 passed (51)
```

Covering: HTTP negotiation (`client-detector.test.ts`, 24 cases — missing
headers, wildcards, q-values, explicit `q=0` exclusions, curl UA detection,
browser-HTML-preference precedence), the terminal engine (`text.ts`/
`layout.ts` primitives — width measurement, wrapping, sanitization, table,
aligned list, narrow layouts, empty values, accented/wide characters), the
content service (shared-data shape and stability), and the renderers
(every output line ≤80 columns, no HTML tags, copyable curl lines present).

```
$ npm run coverage
Statements   : 97.00% (194/200)
Branches     : 90.82% (99/109)
Functions    : 98.00% (49/50)
Lines        : 98.82% (168/170)
```

(`src/proxy.ts` and the trivial `cn.ts` wrapper are excluded from this
report — the former is exercised by the HTTP integration script against a
real server, not practical to unit-test in isolation since it depends on
Next's `NextRequest`/`NextResponse`.)

## 5. HTTP integration verification (`npm run verify:http`)

This script starts its own `next start` (production) server on a free
port, drives it with real Windows `curl.exe`, and checks every requirement
from §3/§6 of the brief. **19/19 checks passed.** Full run:

```
PASS - Browser GET / returns 200
PASS - Browser GET / returns text/html
INFO - Browser GET / Vary header is framework-controlled: "rsc, next-router-state-tree,
       next-router-prefetch, next-router-segment-prefetch, Accept-Encoding" (Cache-Control:
       no-store is what actually prevents cache contamination, verified below)
PASS - curl GET / returns 200
PASS - curl GET / returns text/plain; charset=utf-8
PASS - curl GET / has Cache-Control: no-store
PASS - curl GET / has Vary header including Accept and User-Agent
PASS - curl GET / body stays within 80 columns
PASS - curl GET / body is plain text (no HTML tags)
PASS - curl GET /help returns 200 text/plain
PASS - curl GET /help body stays within 80 columns
PASS - curl GET /help body contains a copyable curl command
PASS - Home: HTML and terminal bodies share the same resource title
PASS - Help: HTML and terminal bodies both link back to Home
PASS - HEAD / returns 200 with no body
PASS - curl GET /help?demo=1 still returns 200 text/plain (query preserved through rewrite)
PASS - curl GET /does-not-exist returns a real 404 (not a disguised success page)
PASS - Browser GET /does-not-exist returns 404 (HTML)
PASS - No cache contamination: browser->curl->browser on / all return the expected representation
PASS - Local response time for curl GET / was ~0.05-0.09s (informational; the 10s limit
       applies to a deployed environment, not this local measurement)

19/19 checks passed.
```

See `docs/DECISIONS.md` §5 for the empirical finding behind the one `INFO`
line (Next.js's own App Router pipeline sets its own `Vary` for the HTML
path and cannot be overridden from Proxy for that header specifically).

The script correctly starts and fully tears down its own server (confirmed
via `netstat` before/after — no orphaned listener left behind). An earlier
bug where `child.kill()` only killed the shell wrapper (not the actual
`next start` process) was found and fixed; see `docs/DECISIONS.md`.

### 5.1 Representative real `curl.exe` output

```
$ curl.exe -sS -D - --max-time 10 http://localhost:3199/
HTTP/1.1 200 OK
x-middleware-rewrite: /terminal-response
Vary: rsc, next-router-state-tree, next-router-prefetch, next-router-segment-prefetch, Accept, User-Agent, Accept-Encoding
cache-control: no-store
content-type: text/plain; charset=utf-8
Date: Tue, 01 Dec 2026 15:36:21 GMT
Connection: keep-alive
Keep-Alive: timeout=5
Transfer-Encoding: chunked

DUALIS
======

One application. Two representations. One source of truth.

********************************************************************************
DEMO DATA: Demo data: all statistics and resources below are illustrative
placeholders for this preparation exercise.
********************************************************************************

DUALIS is one application with two representations and one source of truth. A
browser and curl requesting this exact URL receive the same information,
rendered for their own medium.

DEMO STATISTICS
===============

+--------------------------+-------------------------+-------------------------+
| Metric                   | Value                   | Note                    |
+--------------------------+-------------------------+-------------------------+
| Public URLs shared by    | 2                       | / and /help (demo)      |
| both renderers           |                         |                         |
| Max terminal output      | 80 columns              | enforced on every line  |
| width                    |                         | (demo)                  |
| Representations of each  | 2                       | HTML for browsers,      |
| page                     |                         | UTF-8 text for curl     |
|                          |                         | (demo)                  |
+--------------------------+-------------------------+-------------------------+

DEMO RESOURCES
==============

- HTTP content negotiation
  Category: Architecture
  The same route inspects Accept and User-Agent to decide whether to answer with
  HTML or plain text (demo).

- Terminal rendering engine
  Category: Architecture
  Pure formatting functions turn shared view models into readable, width-safe
  UTF-8 text (demo).

- Repository interface
  Category: Foundation
  Content is read through a repository interface today backed by in-memory
  fixtures, so storage can change later without touching renderers (demo).

NAVIGATION
==========

Home: /
Help: /help
```

```
$ curl.exe -sS -D - --max-time 10 -A "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0 Safari/537.36" -H "Accept: text/html,..." http://localhost:3199/
HTTP/1.1 200 OK
cache-control: no-store
Vary: rsc, next-router-state-tree, next-router-prefetch, next-router-segment-prefetch, Accept-Encoding
X-Powered-By: Next.js
Content-Type: text/html; charset=utf-8
Date: Tue, 01 Dec 2026 15:36:32 GMT
...
```

```
$ curl.exe -sS -D - -X HEAD --max-time 10 http://localhost:3199/
HTTP/1.1 200 OK
x-middleware-rewrite: /terminal-response
Vary: rsc, next-router-state-tree, next-router-prefetch, next-router-segment-prefetch, Accept, User-Agent, Accept-Encoding
cache-control: no-store
content-type: text/plain; charset=utf-8
...
(no body)
```

Note: Windows `curl.exe -I` writes its header dump into the body output too
(a curl quirk, not a server bug) — `-X HEAD` was used for the real HEAD
check, confirmed to return a genuinely empty body.

## 6. Browser (Playwright) verification

**Status: PASS — 8/8 tests passed.**

`@playwright/test` is installed as a dev dependency and
`tests/e2e/pages.spec.ts` covers: home page HTML negotiation + heading +
demo badge visibility, help page curl-example copy buttons, cross-page
navigation, and keyboard focusability of the copy button — each run against
both a `"Desktop Chrome"` and a `"Mobile Chrome"` (`Pixel 7` viewport)
Playwright project, per the brief's "desktop and mobile" requirement.

`npx playwright install chromium` was run first. The sandboxed network
connection to Playwright's CDN measured at only ~300 KB/s (confirmed
directly with `curl.exe -L` against the Chromium build asset: 5.99MB in
20s before timeout), so the ~450MB Chromium + ffmpeg download took about
10 minutes — slow, not blocked. Once installed, `npm run test:e2e` built
and started its own production server (via Playwright's `webServer`
config) and ran all 8 tests successfully:

```
$ npm run test:e2e

Running 8 tests using 6 workers

  ok 1 [Desktop Chrome] › navigation between home and help works (13.5s)
  ok 2 [Desktop Chrome] › copy button is keyboard-focusable (6.5s)
  ok 3 [Desktop Chrome] › help page renders curl examples with copy buttons (6.5s)
  ok 4 [Desktop Chrome] › home page renders the HTML representation (6.7s)
  ok 5 [Mobile Chrome]  › help page renders curl examples with copy buttons (6.7s)
  ok 6 [Mobile Chrome]  › home page renders the HTML representation (6.5s)
  ok 7 [Mobile Chrome]  › navigation between home and help works (7.1s)
  ok 8 [Mobile Chrome]  › copy button is keyboard-focusable (3.8s)

  8 passed (1.1m)
```

The Playwright-managed `webServer` process was confirmed fully stopped
afterward (`netstat` showed port 3000 clear, no orphaned process).

## 7. Requirement-by-requirement PASS/FAIL/BLOCKED

| # | Requirement | Result |
|---|---|---|
| 1 | npm, current stable Next.js (App Router), React, strict TS, Tailwind, ESLint, `src/` layout | PASS |
| 2 | Exact resolved versions + commit-ready lockfile recorded | PASS |
| 3 | No nested `dualis` dir; Windows path with space handled | PASS |
| 4 | Required dependencies installed; `cli-table3` only if it helps (not added) | PASS |
| 5 | No Postgres/Docker/auth/external API/AI/xterm/advanced CRUD; repository interface defined | PASS |
| 6 | Architecture matches the specified module layout | PASS |
| 7 | `proxy.ts` used (Next 16's renamed convention, confirmed via installed package docs) | PASS |
| 8 | Shared repository/service functions + typed view models for both renderers | PASS |
| 9 | Fixtures in exactly one source (`data/demo-content.ts`); no duplicated hardcoded stats | PASS |
| 10 | Allowlisted route→renderer mapping; assets/APIs/internal routes excluded from matcher; no rewrite loop | PASS |
| 11 | Rewritten internal route not treated as a security boundary (directly reachable, by design) | PASS |
| 12 | curl UA + explicit `text/plain` Accept detection; `*/*` not auto-curl; q=0/browser-preference respected; pure tested function | PASS (24 unit tests) |
| 13 | Internal rewrite, same public URL, no redirect, query preserved, `/` and `/help` supported | PASS |
| 14 | Correct 404 for unknown paths (real 404, not fake success) | PASS |
| 15 | `Content-Type: text/plain; charset=utf-8`; `Vary`/cache headers; HEAD has no body | PASS (see §5 INFO note re: HTML-path Vary) |
| 16 | Browser→curl→browser cache-contamination check in production mode | PASS |
| 17 | No HTML tags/scripts in terminal output | PASS |
| 18 | Terminal engine primitives (heading, wrap, kv rows, divider, table/list, section, nav, compose) | PASS |
| 19 | `string-width` for width, not `.length`; handles long tokens/narrow layouts/accents/wide chars/empty values | PASS |
| 20 | Sanitizes control chars/escapes/embedded newlines; ASCII borders; no ANSI by default | PASS |
| 21 | Every output line's width validated in tests | PASS |
| 22 | Real shared data (stats + resources) from services; copyable curl help/nav | PASS |
| 23 | Terminal output needs no JS/terminal emulator | PASS |
| 24 | Demo home + help only; clearly labeled demo; original DUALIS identity/tokens/accessibility/reduced motion; local fonts only | PASS |
| 25 | npm scripts: dev/build/start/lint/typecheck/test/coverage/test:e2e/HTTP verification | PASS |
| 26 | Unit tests for negotiation/service/renderer edge cases | PASS |
| 27 | HTTP integration tests against a real production server (status/headers/HEAD/query/parity/404/width) | PASS |
| 28 | Playwright desktop+mobile; report if installation is blocked | PASS (8/8; install was slow, not blocked) |
| 29 | Real Windows `curl.exe` output + headers recorded | PASS |
| 30 | Local response-time measurement, with explicit caveat it doesn't prove remote performance | PASS |
| 31 | README + `docs/ARCHITECTURE.md` + `docs/DECISIONS.md` + this report | PASS |
| 32 | Explicit-vs-design-decision requirements documented | PASS (`docs/DECISIONS.md`) |
| 33 | No claim of final challenge compliance; no deployment; stop after Phase 01 | PASS (see note at end) |

## 8. Files created (by area)

```
src/app/{page.tsx,help/page.tsx,layout.tsx,globals.css}
src/app/terminal-response/[[...path]]/route.ts
src/components/ui/{Badge,CodeBlock,CopyButton,Section,cn}.{tsx,ts}
src/core/models/content.ts
src/core/repositories/content-repository.ts
src/core/services/content-service.ts
src/data/demo-content.ts
src/http/client-detector.ts
src/terminal/engine/{text,layout}.ts
src/terminal/components/blocks.ts
src/terminal/renderers/{home,help}.ts
src/proxy.ts
tests/unit/{client-detector,terminal-engine,content-service,renderers}.test.ts
tests/integration/verify-http.mjs
tests/e2e/pages.spec.ts
vitest.config.mts, playwright.config.ts, .prettierrc.json, .prettierignore
README.md, docs/{ARCHITECTURE,DECISIONS,PHASE_01_REPORT}.md
```

## 9. Remaining blockers / deviations at time of writing

- None outstanding. Playwright browser install was slow (sandboxed network
  ~300 KB/s), not blocked, and completed successfully with all 8 e2e tests
  passing (§6).
- `Vary` on the HTML (browser) response does not literally contain
  `Accept, User-Agent` due to a Next.js 16 framework behavior (documented,
  §5 and `docs/DECISIONS.md` §5); `Cache-Control: no-store` is the actual
  cache-contamination mitigation and is verified present on both
  representations.
- Unknown paths outside `/` and `/help` get Next's standard HTML 404
  rather than a terminal-specific plain-text 404 — in scope per "Support
  `/` and `/help` in this phase" (see `docs/DECISIONS.md` §4).

This report does not claim compliance with any future/unpublished national
competition rules — it verifies exactly the explicit Phase 01 requirements
in `PROMPT_PHASE_01.md`. Per the brief, no Phase 02 work was started; this
phase stops here for human review.
