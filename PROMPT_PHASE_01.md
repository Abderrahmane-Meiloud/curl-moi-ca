# DUALIS — Phase 01: Foundation & HTTP Rendering Proof

## Role and scope
Act as a senior software engineer with expertise in Next.js, TypeScript, HTTP, testing, and accessible UI/UX. Implement the foundation, not merely a plan. Work only in `C:\Nuit de linfo\dualis`. Inspect the existing workspace, Node.js, npm, Git and curl.exe first. Preserve existing files. Do not disable permission checks, access secrets, deploy, push to Git, or make unrelated system changes. Report blockers accurately. This is a generic preparation exercise; use it in the competition only if its rules permit pre-existing work.

## Objective
DUALIS is one application with two representations and one source of truth. A browser and curl request the exact same public URL. The browser receives normal HTML; curl receives readable UTF-8 plain text, at most 80 display columns wide. Do not scrape HTML, call an AI model, or require a custom CLI. The national topic and final judging criteria are unknown; use explicitly labeled demo data only.

## 1. Initialize the workspace
- Use npm, a current stable compatible Next.js release (App Router), React, strict TypeScript, Tailwind CSS, ESLint, and `src/` layout. Check official documentation and installed runtime compatibility before choosing versions. Record exact resolved versions and commit-ready lockfile. Do not use prereleases.
- The target directory is already the project root; do not create another nested dualis directory. Handle Windows paths containing spaces.
- Dependencies: lucide-react, clsx, tailwind-merge, zod, string-width, wrap-ansi, strip-ansi. Add cli-table3 only if it demonstrably simplifies rendering while preserving width limits. Development: vitest, @vitest/coverage-v8, prettier, and @playwright/test for browser verification. Avoid unnecessary packages.
- No PostgreSQL, Docker, authentication, external API, AI, xterm emulator or advanced CRUD in Phase 01. Define a repository interface so persistence can be added later.

## 2. Architecture
Implement a small, modular architecture, adapted to Next.js conventions:

```
src/
  app/
    page.tsx
    help/page.tsx
    terminal-response/[[...path]]/route.ts
  components/ui/
  core/models/
  core/repositories/
  core/services/
  data/
  http/client-detector.ts
  terminal/engine/
  terminal/components/
  terminal/renderers/
  proxy.ts
 tests/unit/
 tests/integration/
 tests/e2e/
```

Use `proxy.ts` on compatible Next.js versions or the officially supported equivalent if necessary. Use server-only shared repository/service functions and typed view models consumed by both renderers. Keep fixtures in exactly one source; no duplicate hardcoded statistics in UI components. Avoid heavyweight dependency injection and unnecessary abstraction. Use an allowlisted mapping of supported public page routes to terminal renderers. Keep assets, framework internals, APIs, non-GET/HEAD requests and internal terminal routes out of the rewrite matcher; prevent rewrite loops. Do not assume rewritten internal routes are inaccessible or use them as a security boundary.

## 3. HTTP content negotiation
- Detect standard curl User-Agent (case insensitive) and explicit preference for `text/plain` in Accept. Handle missing headers, wildcards, media type parameters and q-values predictably. Do not classify every `Accept: */*` client as curl. Browser requests and browser navigation must remain normal HTML. Document precedence; respect explicit q=0 exclusions and browser HTML preferences where applicable. Keep the detector a pure tested function.
- Internally rewrite recognized terminal GET/HEAD requests to a route handler without changing the public URL or issuing a redirect to a separate terminal address. Preserve query parameters. Support `/` and `/help` in this phase. Provide correct 404 behavior for unknown paths; do not return a fake successful page.
- Return `Content-Type: text/plain; charset=utf-8` for terminal text. Ensure both representations have suitable `Vary: Accept, User-Agent` and safe cache behavior (prefer no-store for this prototype; verify actual response headers and framework behavior). Avoid overwriting framework-required Vary values. HEAD must return headers without a body. Never treat client detection as authentication.
- Test browser then curl then browser on the same URL in production mode to detect cache contamination. No HTML tags or scripts in terminal output.

## 4. Terminal engine
Implement pure TypeScript formatting functions: heading, paragraph wrapping, key-value rows, divider, table or aligned list, section, navigation links, and page composition. Default maximum width 80 display columns. Use string-width, not JS string length, for width calculations. Handle long unbroken strings, narrow layouts, accents, Unicode wide characters and empty values. Sanitize untrusted content including control characters, escape sequences and embedded line breaks in single-line fields; no ANSI styling by default. Use portable ASCII borders and plain UTF-8 text. Validate every output line's display width in tests. Use real data from shared services, including sample statistics and sample resource summaries. Provide meaningful help/navigation using copyable curl commands. The curl response must not need JavaScript or a terminal emulator.

## 5. Web foundation and design direction
Build only a responsive demo home and help page. Clearly label the content as demo. Premium editorial minimalism inspired by the supplied Othila Academy visual direction, without copying its brand, logo, site or content. Use original DUALIS identity, dark ink, warm cream, restrained burnt-orange accent, serif headings, readable sans-serif body, monospace terminal examples. Define design tokens using CSS variables and reusable components; ensure accessible contrast, keyboard focus, semantic HTML, mobile layouts, reduced motion. Use local/system font fallbacks to avoid build-time dependence on external fonts. No fake live statuses or claims. Do not build the final dashboard, catalogue, details, or playground until the national topic is known. Include copyable example commands and shared demo content.

## 6. Verification and scripts
Provide npm scripts for dev, build, start, lint (explicit ESLint CLI), typecheck (tsc --noEmit), test, coverage, test:e2e and HTTP integration verification. Use cross-platform Node scripts where shell differences matter. Run unit tests for negotiation, repository/service and renderer edge cases. Run HTTP integration tests against an actual production server; verify HTTP status, content type, Vary/cache, HEAD, query handling, same URL and shared data parity, unknown route handling and 80-column limits. Test browser rendering on desktop and mobile via Playwright if available. If browser installation is blocked, report it, not a pass. Use real Windows curl.exe and record output, including response headers. Measure response duration on local production server; the competition command must complete in 10 seconds in a deployed environment later; local results do not prove remote performance.

Example Windows commands (adjust port only if necessary):
```
npm run lint
npm run typecheck
npm test
npm run build
npm start
curl.exe -sL --max-time 10 http://localhost:3000/
curl.exe -sS -D - --max-time 10 http://localhost:3000/help
curl.exe -sS -H "Accept: text/html" -A "Mozilla/5.0" http://localhost:3000/
```
Manage any test server started by you safely; stop only your own processes. Never fabricate logs or claim tests ran when they did not.

## 7. Deliverables and gate
Create README.md with Windows setup, exact run commands, route behavior, architecture and limitations. Create `docs/ARCHITECTURE.md`, `docs/DECISIONS.md` and `docs/PHASE_01_REPORT.md` with evidence, resolved versions, commands, results, remaining blockers and deviations. Include actual terminal output, representative browser/terminal HTTP headers, test counts, and build status. Document which requirements are explicit (same URL/content/data, text on 80 columns, curl command with 10-second timeout) and which are proposed design decisions. Do not claim final challenge compliance before the final rules are published. No deployment or later phase implementation.

Implement sequentially: environment -> project initialization -> shared data/services -> negotiation -> terminal renderer -> demo web -> verification. Fix failures within scope before marking PASS. End with a concise report: files created, architecture, commands run, test counts, actual HTTP evidence, PASS/FAIL/BLOCKED per criterion. Stop after Phase 01 and await human review before proceeding.
