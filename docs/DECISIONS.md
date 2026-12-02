# curl-moi ça — Decisions

This document records the design decisions made on top of the project's
core requirement (same public URL, two representations, one source of
truth) and the empirical findings about actual framework behavior
discovered while building and testing it. It does not claim compliance
with any unpublished competition rules — see "Competition-rules scope"
below.

## 1. Negotiation precedence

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

Treating an explicit Accept preference as authoritative, and reserving
User-Agent sniffing for the ambiguous/tied case, means a bare `Accept: */*`
is never over-trusted as "this is curl," while an explicit `q=0` exclusion
or browser HTML preference is still respected. Covered by
`tests/unit/platform/http/client-detector.test.ts` (24 cases).

## 2. Allowlist-based rewriting, not a blocklist

`proxy.ts` matches **only** the known public routes (both in
`config.matcher` and in a runtime `Set`/regex check), rather than matching
broadly and excluding assets, APIs, etc. This keeps assets, framework
internals, APIs, non-GET/HEAD requests and the internal terminal route
itself out of the rewrite matcher, and prevents rewrite loops, by
construction — there is nothing to exclude because nothing else is ever
matched in the first place.

## 3. `/terminal-response/[[...path]]` is reachable directly, by design

Visiting `/terminal-response/help` directly works and returns the same
content as the rewritten `/help` request. This is intentional, not an
oversight: the internal route is not a security boundary, and it serves
the same public content either way.

## 4. Unknown paths outside the allowlist get Next's standard 404 (HTML)

A request to e.g. `/does-not-exist` never reaches the proxy's negotiation
logic at all — it falls through to Next.js's own App Router 404 handling,
which is HTML regardless of client. This is still a **real** `404` status
(verified for both a curl-like and a browser-like request in
`tests/integration/verify-http.mjs`). The `/terminal-response/[[...path]]`
route handler itself _does_ return a `text/plain` 404 for any unrecognized
segment under that internal route, so the plain-text 404 code path exists
and is tested — it's just not wired to arbitrary top-level paths, since the
terminal representation is intentionally scoped to the six allowlisted
routes.

## 5. `Vary` on the HTML (browser) response is framework-controlled

**What was tried:** `proxy.ts` originally appended `Accept` and
`User-Agent` to the `Vary` header on the `NextResponse.next()` continuation
for the browser/HTML path.

**What was observed** (via `tests/integration/verify-http.mjs` against a
real `next start` server): the HTML response's final `Vary` header is
`rsc, next-router-state-tree, next-router-prefetch,
next-router-segment-prefetch, Accept-Encoding` — Next.js's own App Router
rendering pipeline sets this header itself, downstream of Proxy, and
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
  stale or mismatched representation — `Vary`'s practical role here is
  moot when nothing is ever cached.

## 6. `force-dynamic` on every page

`export const dynamic = "force-dynamic"` is set on every page so Next
never statically optimizes them at build time, keeping behavior consistent
with the fact that content negotiation for the same URL depends on
per-request headers.

## 7. Fonts: local/system stacks, no `next/font/google`

CSS variable font stacks (`serif`/`sans`/`mono` falling back to system
fonts) are used instead of `next/font/google`, to avoid a build-time
external font dependency.

## 8. `cacheComponents`/`partialPrefetching` disabled in `next.config.ts`

These experimental caching/prefetching features are turned off: they
introduce additional implicit caching boundaries that would complicate
reasoning about per-request header-based negotiation and the
prefer-`no-store` approach above.

## 9. zod used for fixture/content validation, not request parsing

There is no user input to validate (no forms, no query-driven content
beyond the search/filter and `?color=` params, which are read directly as
strings). `zod` is used instead at the `ContentRepository`/service
boundary: `StatItem`, `ResourceItem`, `CurlExample`, and `NavLink` are
defined as zod schemas (with `z.infer` for the TypeScript types), and the
repository parses the fixture arrays against them at module load. This
fails fast on malformed fixture data and anticipates a future repository
implementation reading from a real, less-trusted store.

## 10. `table()` vs. `alignedList()`

The terminal engine provides both. `table()` (fixed-width ASCII-bordered
columns) is used for the short Metric/Value/Note stats; `alignedList()`
(bulleted entries with wrapped free-text bodies) is used for resources,
whose summaries are full sentences that don't fit well in narrow fixed
columns.

## 11. French as the primary UI language

All UI copy — pages, terminal renderers, and the data in
`content.fixtures.ts` that both the HTML and terminal renderers read
from — is in French. Because both representations come from the exact same
fixture constants, translating the data (rather than only the HTML
templates) keeps the "one source of truth" guarantee fully intact.

**Left untranslated, deliberately:** the `curl-moi ça` brand name, and
every literal `curl.exe ...` shell command (commands are not prose).

## 12. Why `#FF6534` was split into two tokens

See `docs/DESIGN_SYSTEM.md` for the full contrast computation. Summary: the
vivid brand orange fails WCAG AA as text on the page background or with
white text on top of it. It is kept verbatim as `--color-accent-vivid` for
backgrounds only (paired with dark-ink text), and a separately-derived,
darker `--color-accent` is used everywhere accent is text. Both read as the
same "burnt orange" family; neither is silently inaccessible.

## 13. Why the Othila Academy reference could only be inspected structurally

The reference site (`https://othila-academy.com`) was fetched for
inspection (an isolated fetch, not a logged-in session — no access
controls were bypassed). The fetch succeeded, but the tool available at
the time converted the page to Markdown, stripping `<style>`/`<link>`/
inline styles/CSS custom properties before any color, font, or exact
spacing value could be read. Section structure (hero → stat row → card
grid → process steps → FAQ, etc.) was recorded and used as layout
*inspiration* for this app's own stat-row/filter-chip/card-grid patterns —
not its colors, copy, or branding, which are original to this project.

## 14. Dynamic route matching: `/explore/:id`

Next's Proxy `matcher` supports `:param`-style literal pattern strings
natively, so `"/explore/:id"` is in `proxy.ts`'s matcher literal rather
than reaching for a path-matching library. `platform/http/terminal-routes.ts`'s
`isTerminalPath()` implements the equivalent check with one bounded regex
(`/^\/explore\/([^/]+)$/` — exactly one non-empty segment, no further
slashes) rather than a general-purpose router.

## 15. Registry design: a resolver function, not a flat record

A flat `Record<string, Renderer>` cannot represent "any `explore/<id>`" as
a single entry. `modules/content/terminal/registry.ts` instead exports a
`resolveContentTerminalText(key, searchParams)` function: static keys
(`""`, `"help"`, `"dashboard"`, `"playground"`) are handled directly;
`"explore"` forwards `?q=`/`?category=` to `getExploreContent()` (the same
application service the web page calls); and any `"explore/<id>"` key is
dispatched to `getExploreDetailContent()`, returning `null` (→ a real 404)
for an unknown id. `CONTENT_TERMINAL_KEYS` (a plain string list, with
`"explore/:id"` standing in for the whole dynamic family) exists purely so
the matcher/registry consistency test has something to compare against
`TERMINAL_PATHS`; the dynamic case's actual dispatch behavior is tested
directly against the function, not inferred from the key list.

## 16. Playground: real comparison, no arbitrary execution

The Playground page offers exactly four hardcoded, known local routes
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

## 17. Why `/playground` still gets a terminal response

Rather than leaving it out of `TERMINAL_PATHS` entirely (which would mean
curl gets the full interactive page's raw HTML — unreadable), it's
included with a short, dedicated notice (`renderPlaygroundTerminalNotice()`)
explaining the page is web-only and listing the real routes it compares.
This keeps all six routes consistently content-negotiated at the HTTP
layer, which is simpler to reason about and test than a special-cased
exception.

## 18. What was deliberately not built

No database, no Docker, no authentication, no AI, no scraping pipeline, no
external service call. `/explore`'s "search" is an in-memory `Array.filter`
over the same fixture data the repository already serves (via
`getExploreContent()`); the dashboard's category breakdown and the explore
filters are both computed from `getResources()` in `content.service.ts`,
not from new repository methods — the underlying data-access pattern
doesn't change, only how the application layer shapes it for different
views.

## 19. Hero animation system: GSAP everywhere it needs real JS, plain CSS elsewhere

GSAP (+ its ScrollTrigger and SplitText plugins, both free as of the
installed 3.15.x) drives every effect that genuinely needs JavaScript —
pointer tracking, scroll-position triggers, text splitting, numeric
tweening: the home hero's line-by-line headline reveal (`HeroHeadline.tsx`,
`SplitText`), the staggered paragraph/CTA and stat-row entrances
(`HeroReveal.tsx`), the floating brand logo (`HeroLogo.tsx`), the magnetic
CTA hover (`MagneticButton.tsx`), the animated stat counters
(`StatCounter.tsx`), and the resource cards' scroll reveal
(`ScrollReveal.tsx`, `ScrollTrigger`). The hero's slow background-gradient
drift and the nav links' hover underline are plain CSS (`@keyframes` /
`::after` + `transition`) — neither needs pointer tracking or scroll
position, so a GSAP tween would be strictly more code for the same
result, and CSS already gets reduced-motion handling for free from the
existing global rule.

All GSAP-driven components share one loader (`gsap-client.ts`) that
dynamic-`import()`s GSAP and registers the plugins exactly once; this
keeps GSAP out of the server bundle entirely (it touches `window` at
import time) and out of every page that doesn't animate. Every component
checks `prefers-reduced-motion` itself before animating anything — skipped
entirely, not just shortened, consistent with the CSS reduced-motion rule
— and every effect is reverted/killed in its `useEffect` cleanup
(`SplitText.revert()`, `tween.kill()`, `ScrollTrigger` instances killed,
event listeners removed) so remounts (e.g. Fast Refresh) never leak
duplicate tweens or triggers. Every continuous-pointer-tracking component
(below) additionally checks for a fine pointer (`hover: hover` and
`pointer: fine`) so it never activates on touch devices, where it has no
meaning. Content itself is never gated on JS: every animated element is
already present and correct in the server-rendered HTML; GSAP only
restyles the entrance/interaction, never the content.

### Continuous pointer interactions (`quickTo`, not a tween per event)

A second layer of hero components tracks the mouse *continuously*, not
just on entrance: `HeroSpotlight.tsx` (a radial-gradient highlight that
tracks the cursor across the hero — this is both "the spotlight" and "the
interactive gradient," the same motion, not two separate systems),
`HeroLogo.tsx`'s parallax layer (a few px of logo shift toward the cursor,
tracked across the whole hero, layered via a second wrapper element so it
never fights the logo's own entrance/float tween on the same transform
property), and `TiltCard.tsx` (a subtle 3D tilt on resource cards,
following the cursor within each card's own bounds). All three — plus
`MagneticButton.tsx`'s hover pull — use `gsap.quickTo`, not a fresh
`gsap.to()` per `mousemove` event: `quickTo` builds one reusable, highly
optimized setter per axis/property up front, which is the GSAP-documented
way to drive a tween from a high-frequency event without rebuilding tween
machinery 60+ times a second.

Two `quickTo` naming gotchas hit during development, both now avoided
throughout (`TiltCard.tsx` has the full explanation in its own doc
comment): use GSAP's canonical `rotationX`/`rotationY`, not the CSS-alias
spelling `rotateX`/`rotateY` (the alias resolves too late for `quickTo`'s
fast-update property cache); and tween `scaleX`/`scaleY` separately, never
the `scale` shorthand (it's a compound alias for both, and `quickTo`'s
fast path can't target it directly — this is the literal advice in GSAP's
own console warning for the mistake: "not eligible for reset. Try
splitting into individual properties"). Verified clean by driving every
interaction with a headless browser and asserting zero console
warnings/errors (`tests/e2e/animations.spec.ts`, "no console errors or
warnings across a full hover/mousemove journey").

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
- A single hydration-mismatch warning ("1 Issue" in the Next.js dev
  overlay) traced to a browser extension, not application code: the dev
  server's own browser-log forwarding (`.next/dev/logs/next-development.log`)
  showed `bis_skin_checked`/`bis_register`/`__processed_<uuid>__`
  attributes injected into nearly every element — a known signature of
  security/privacy browser extensions (e.g. Avast/AVG "Online Security")
  that rewrite the DOM before React hydrates. Confirmed non-reproducible:
  a clean, extension-free headless Chromium session against the same
  server produced zero console errors/warnings. Fix: `suppressHydrationWarning`
  on `<html>` and `<body>` in `src/app/layout.tsx` (the two elements the
  extension actually touches) — the standard, scoped escape hatch React
  itself documents for exactly this case; it does not hide genuine
  hydration bugs elsewhere, since the prop isn't set on any other element.

## Competition-rules scope

No published national-challenge rules are available to confirm whether
pre-event preparation work is in scope, and no national topic is assumed
or invented anywhere in this codebase. This repository is generic, reusable
preparation: original branding and content only, no invented competition
subject, and no claim of final submission eligibility anywhere in these
docs or the UI.
