# Phase 07 — Final Correction

Scope: remove demo terminology, correct the web UI/UX to the specified palette and light-by-default theme, redesign the terminal output with ANSI color, fix the route/resource statistics to be computed rather than hardcoded, and verify everything end to end.

## 1. Demo terminology removed

- All "Demo"/"Démo"/"Démonstration"/"(démo)" strings removed from fixtures, service output, and UI (`DemoBadge` component deleted, `demoNotice` field removed from every content model).
- `DemoStat`/`DemoResource` type names were kept (internal-only identifiers, never rendered) to avoid a pointless rename churn across the codebase.
- Enforced by an E2E test parametrized over all 6 routes asserting `body.innerText()` never matches `/d[ée]mo/i`.

## 2. Web UI/UX corrected

- `globals.css` rewritten to the exact Phase 07 palette (hero gradient, orange accent, light backgrounds, dark footer) with `html { color-scheme: light }` and the `prefers-color-scheme: dark` media query removed entirely, so the theme no longer depends on OS preference.
- `SiteHeader` rebuilt: fixed (not sticky) positioning so it visually overlaps the hero, scroll-triggered dark→light transition, original `BrandMark` SVG added to the hero.
- Default Next.js favicon deleted (`src/app/favicon.ico`).
- All 6 routes (`/`, `/help`, `/dashboard`, `/explore`, `/explore/[id]`, `/playground`) use the shared tokens/components consistently.
- Enforced by an E2E test parametrized over `light`/`dark`/`no-preference` OS color schemes, asserting the body background is always `rgb(255, 249, 246)`.

## 3. Terminal UX redesigned

- New `platform/terminal/ansi.ts` applies 24-bit ANSI SGR color (orange / cream / muted) as the last step on already width-correct plain text, so it never interferes with width measurement or sanitization.
- Colors are **on by default** for curl; `?color=never` strips them (verified both ways, including that visible width stays ≤80 columns after stripping ANSI).
- Output restructured into a compact branded header (`DUALIS / PAGE`) + numbered sections + copyable `curl.exe` navigation commands built from the real public origin (`platform/http/origin.ts`), never a hardcoded `localhost`.
- `text/plain; charset=utf-8` and the no-argument jury command continue to work unchanged.

## 4. Data consistency fixed

- "Key figures" (routes with full terminal text, resources available, terminal width) are now computed from `ROUTE_OVERVIEW` and `getResources()` — nothing is hardcoded. `ContentRepository.getStats()` was removed entirely since the figures are now genuinely derived.
- The dashboard's route table distinguishes terminal-backed routes from the web-only `/playground` fallback, matching `platform/http/terminal-routes.ts`.

## 5. Verification — actual results

All commands run from `C:\Nuit de linfo\dualis` on 2026-12-01.

| Check | Result |
|---|---|
| `npm run typecheck` | clean, 0 errors |
| `npm run lint` | clean, 0 warnings/errors |
| `npm run check:architecture` | PASS — 37 files, no import cycles, no forbidden layer dependencies |
| `npm run coverage` (unit) | **128/128 tests passed**, 10 files. Coverage: 96.45% stmts / 93.03% branch / 96.38% funcs / 97.38% lines |
| `npm run build` | production build succeeds (7 app routes + Proxy, Turbopack) |
| `npm run verify:http` | **34/34 checks passed** (real HTTP requests against the production build, including new demo-wording, ANSI-default, `color=never`, and key-figure-accuracy checks) |
| `npm run test:e2e` | **46/48 passed, 2 intentionally skipped, 0 failed** — reproduced stable across two consecutive clean runs |

New/updated focused tests added for this phase:
- No visible demo terminology (6 routes × body text check)
- Light theme regardless of OS preference (`light`/`dark`/`no-preference` × background-color assertion)
- ANSI color on by default, and absent/clean under `color=never` (unit + HTTP)
- ANSI-stripped visible width stays ≤80 columns
- Key figures are computed from the real route/resource data, not fixed values
- `resolveOriginFromRequest` unit tests (env override, trailing-slash stripping, request-derived fallback)

### Skipped tests (explained)
`Home (/) full nav` and `Navigation desktop nav moves between home and help` are each skipped on the **Mobile Chrome** project only (`test.skip(isMobile, ...)`, pre-existing from an earlier phase, unchanged here). The desktop nav bar is hidden below the `sm:` breakpoint by design; mobile navigation itself is covered by the separate "Mobile menu" test, which runs (and passes) on both projects.

### A real bug found and fixed during verification
The "Mobile menu" E2E test was intermittently timing out when the full suite ran in parallel. Inspecting the failure's page snapshot showed a genuine `button "Open Next.js Dev Tools"` element in the DOM — Next.js 16's built-in on-screen indicator (see `devIndicators` in the Next docs), which was overlapping and intercepting clicks on the mobile toggle on narrow viewports. Fixed by setting `devIndicators: false` in `next.config.ts` — appropriate regardless of the test, since this floating button has no place in a production UI. Reproduced the failure, applied the fix, and confirmed the fix across two independent full-suite runs.

## Known limitations

- `platform/http/origin.ts`'s `getPublicOrigin()` depends on `next/headers` and is only exercised indirectly (through `verify:http` and E2E against a real server), the same pattern already used for `proxy.ts`. Its pure helper, `resolveOriginFromRequest()`, has direct unit tests.
- No git repository is initialized in this project, so the changed-files list below was compiled manually from the session's edits rather than from a diff.
- On Windows, both Playwright's own `webServer` and the `verify:http` script can leave an orphaned `node` process tree listening on port 3000 if a run is interrupted; this was observed and worked around operationally (check `netstat`, `taskkill //PID <pid> //T //F`) rather than being a defect in DUALIS itself.

## Changed files

**New:**
- `src/platform/http/origin.ts`
- `src/platform/terminal/ansi.ts`
- `src/shared/ui/BrandMark.tsx`
- `tests/unit/platform/http/origin.test.ts`
- `docs/evidence/phase07/*.png` (desktop/mobile screenshots)
- `docs/PHASE_07_REPORT.md`

**Deleted:**
- `src/shared/ui/Badge.tsx`
- `src/app/favicon.ico`

**Modified:**
- `src/modules/content/content.models.ts`, `content.repository.ts`, `content.repository.in-memory.ts`, `content.fixtures.ts`, `content.service.ts`
- `src/modules/content/terminal/blocks.ts`, `registry.ts`, `playground-routes.ts`, `renderers/{home,help,dashboard,explore,explore-detail}.ts`
- `src/app/terminal-response/[[...path]]/route.ts`, `src/app/globals.css`, `src/app/layout.tsx`
- `src/app/page.tsx`, `src/app/help/page.tsx`, `src/app/dashboard/page.tsx`, `src/app/explore/page.tsx`, `src/app/explore/[id]/page.tsx`, `src/app/playground/page.tsx`
- `src/shared/ui/SiteHeader.tsx`, `src/shared/ui/SiteFooter.tsx`
- `next.config.ts`
- `tests/unit/modules/content/content.service.test.ts`, `renderers.test.ts`, `registry.test.ts`, `playground-routes.test.ts`
- `tests/unit/architecture.test.ts`
- `tests/integration/verify-http.mjs`
- `tests/e2e/pages.spec.ts`

## Local startup

```bash
npm install
npm run dev              # development server at http://localhost:3000
# or, for a production-equivalent run:
npm run build && npm run start

# verification
npm run typecheck
npm run lint
npm run check:architecture
npm run coverage          # unit tests + coverage
npm run verify:http        # real HTTP checks against a built server
npm run test:e2e           # Playwright suite
```
