# curl-moi ça — Design System

Warm editorial direction, inspired by (not copied from) the Othila Academy
reference site's page structure. This document specifies the token system
as actually implemented in `src/app/globals.css`, so it can be reused
consistently and audited later.

## Reference inspection

`https://othila-academy.com` was fetched for structural inspection only (an
isolated fetch, not a logged-in session — no access controls were
bypassed). The tool used converted the page to Markdown, stripping
`<style>`/`<link>`/inline styles/CSS custom properties, so no color, font,
or exact spacing value was read from the live site. What informed this
design is the observed **section structure** only (header/nav, hero with a
stat row, a filter-chip + card-grid catalogue section, a numbered process
section, an FAQ, a footer with link columns) — not its colors, copy, or
branding, all of which are original to this project.

**Logo authorization: pending.** `public/othila-logo.png` (reused as
`src/app/icon.png`, the app favicon, and shown via `BrandMark.tsx`) is
Othila Academy's own official logo, not an original asset of this project.
No documented permission from Othila Academy for this specific use is on
file in this repository — treat it as unauthorized until confirmed
otherwise, and replace it with original artwork if permission cannot be
obtained before any public/competition submission.

## Color tokens

Defined as CSS custom properties in `src/app/globals.css`, mapped into
Tailwind v4 via `@theme inline` (so `bg-background`, `text-accent`, etc.
are ordinary utility classes — no arbitrary values needed in components).
Light theme only, by design, regardless of OS preference (`color-scheme:
light` is set explicitly in `globals.css`) — there is no dark variant.

| Token | Value | Role |
| --- | --- | --- |
| `--color-background` | `#fff9f6` | Page background |
| `--color-surface` | `#ffffff` | Card/panel background |
| `--color-surface-alt` | `#f5eeec` | Secondary surface (e.g. the home page's stat strip) |
| `--color-foreground` | `#351306` | Primary text |
| `--color-muted` | `#7a5a47` | Secondary text |
| `--color-border` | `#e8ddd8` | Thin warm borders |
| `--color-accent` | `#a8390f` | **Text-safe** burnt orange — links, labels, icons, borders |
| `--color-accent-vivid` | `#ff6534` | **Background-only** burnt orange — buttons, hero gradient end, active-filter tint |
| `--color-accent-foreground` | `#2a1206` | Dark-ink text *on* `accent-vivid` backgrounds |
| `--color-hero-from` / `--color-hero-via` / `--color-hero-to` | `#3e1304` → `#571d0a` → `#67260e` | The home page's hero gradient |
| `--color-hero-foreground` / `--color-hero-muted` | `#fff9f6` / `#e3cfc2` | Text on the hero |
| `--color-footer` | `#1e0f07` | Footer background |
| `--color-footer-foreground` / `--color-footer-muted` | `#fff9f6` / `#c9af9e` | Text on the footer |
| `--shadow-card` | soft, two-layer, ink-tinted | Used on cards, never on body text containers |

### Why two accent tokens

`#FF6534` (the brand's vivid orange) measures only **~2.8:1** contrast
against the page background — below WCAG AA (4.5:1 for normal text).
Rather than use an inaccessible color, it is kept **verbatim** as
`--color-accent-vivid` for backgrounds only, always paired with dark-ink
`--color-accent-foreground` text (**~6.0:1** against it), and a
separately-derived, darker, text-safe `--color-accent` (`#A8390F`,
**~6.2:1** against the page background, **~6.5:1** against card surfaces)
is used anywhere accent is used as *text* (links, category labels,
borders). Both read as the same "burnt orange" family; neither silently
fails accessibility. Ratios computed via the standard WCAG relative-
luminance formula against this project's actual token values.

## Typography

```
--font-serif: "Iowan Old Style", "Palatino Linotype", "Georgia", "Times New Roman", serif;
--font-sans:  -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
--font-mono:  ui-monospace, "SFMono-Regular", Consolas, "Liberation Mono", Menlo, monospace;
```

Local/system stacks only — no external font fetch at build time. Serif for
headings (`font-serif`, e.g. `text-3xl`/`text-4xl`/`text-5xl` on `h1`,
`text-2xl` on section `h2`), sans for body copy, mono for terminal/code
examples (`CodeBlock`, the Playground's terminal pane).

## Spacing, grids, breakpoints

- Section rhythm: `py-10` between sections (`Section` component), `py-16`/
  `py-24` for page-level vertical padding, generous `gap-4`/`gap-6` in
  grids — editorial spacing rather than dense SaaS spacing.
- Containers: `max-w-5xl` for wide pages (Home, Dashboard, Explore;
  Playground uses `max-w-6xl` for its two-pane layout), `max-w-3xl` for
  reading-width pages (Help, resource detail).
- Grids: `sm:grid-cols-3` (stats), `sm:grid-cols-2` (resource cards),
  `lg:grid-cols-2` (Playground's two panes).
- Breakpoint: Tailwind's default `sm` (640px) is the one breakpoint this
  project relies on directly — it's where the header switches from the
  mobile hamburger menu to the full desktop nav (`hidden sm:flex` /
  `sm:hidden`), and where grids go from one to two/three columns.
- Radii: `rounded-md` (6px) and `rounded-lg` (8px) throughout, `rounded-full`
  only for pills (filter chips) — modest radii, no `rounded-xl`/
  `rounded-2xl` bubble-chrome.
- Shadows: `shadow-[var(--shadow-card)]` on cards/tables/code blocks only —
  never on body text, nav, or buttons' resting state — restrained.

## Accessible contrast

See the color-token section above for the accent-contrast computations.
Body text (`--color-foreground` on `--color-background`) measures
**~16.1:1**; muted text (`--color-muted` on `--color-background`/
`--color-surface`) measures **~6.0–6.2:1** — both comfortably exceed WCAG
AA (4.5:1). Hero and footer text (light text on the dark hero/footer
backgrounds) measure **~10.8–17.9:1**.

## Keyboard focus

A single global rule in `globals.css`:

```css
:focus-visible {
  outline: 2px solid var(--color-accent);
  outline-offset: 2px;
  border-radius: 2px;
}
```

Applies uniformly to links, buttons, the search input, and filter-chip
links — no component overrides `outline: none`. Verified interactively via
Playwright (`toBeFocused()` and real keyboard-reachable `click()` calls
across the e2e suite, not synthetic coordinates).

## Reduced motion

A single `prefers-reduced-motion: reduce` block in `globals.css` collapses
all CSS animation/transition durations to near-zero and disables smooth
scrolling — this covers the hover/focus transitions (`transition-opacity`/
`transition-colors`/the nav-link underline) and the two CSS-only
animations below.

The home page's hero has a small GSAP-driven animation system (see
`docs/DECISIONS.md` §19 for the full rationale); every piece of it checks
`prefers-reduced-motion` itself (`gsap-client.ts`'s `prefersReducedMotion()`)
and skips entirely when set — never shortened, never silently different
content, just no JS-driven motion:

| Element | Normal motion | Reduced motion |
| --- | --- | --- |
| Hero headline (`HeroHeadline.tsx`) | SplitText splits it into lines, revealed with a rise+fade stagger | Rendered as normal text, no split, fully visible immediately |
| Hero paragraph + CTA (`HeroReveal.tsx`) | Fade/rise in, staggered, after the headline | Visible immediately |
| Stat row (`HeroReveal.tsx`) | Fade/rise in, staggered | Visible immediately |
| Stat values (`StatCounter.tsx`) | Count up from 0 to the real value when scrolled into view | Real value shown immediately, no count |
| Brand logo (`HeroLogo.tsx`) | Fades/scales in, floats gently forever, and shifts a few px toward the cursor across the hero (parallax, fine-pointer only) | Static: no entrance, no float, no parallax |
| Hero CTA (`MagneticButton.tsx`) | Nudges toward the pointer on hover (fine-pointer devices only) | No pointer-tracking translate; normal CSS hover/focus styles still apply |
| Hero spotlight (`HeroSpotlight.tsx`) | A warm radial highlight tracks the cursor across the hero (fine-pointer only) | Stays at its CSS-default centered position, static |
| Resource cards (`ScrollReveal.tsx`, `TiltCard.tsx`) | Fade/rise in, staggered, as the grid scrolls into view; each card also tilts subtly in 3D toward the cursor within its own bounds (fine-pointer only) | Visible immediately, no scroll dependency; no tilt |
| Hero background | Slow `background-position` drift (plain CSS `@keyframes`) | Collapsed to a single frame by the global CSS rule above |

In every case the real content is already correct in the server-rendered
HTML; motion (reduced or not) only ever changes the entrance styling, never
what's there or what it says.

## Component states (the "eight states" a reusable component should define)

| Component | Default | Hover | Focus-visible | Active/selected | Disabled | Loading | Empty | Error |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Nav link | `text-muted` | `text-foreground` + animated underline (`.nav-link`, CSS `::after`) | accent outline + same underline | `aria-current` (filter chips and Playground tabs are marked current) | n/a | n/a | n/a | n/a |
| Filter chip (`/explore`) | `border-border text-muted` | `border-accent text-foreground` | accent outline | `border-accent bg-accent-vivid/10 text-accent` + `aria-current="true"` | n/a | n/a | "Aucune ressource…" empty-state message | n/a |
| Playground tab | `border-border text-muted` | `border-accent text-foreground` | accent outline | same active style + `aria-selected="true"` | n/a | n/a | n/a | n/a |
| Copy button | `Copier` + copy icon | `border-accent text-foreground` | accent outline | `Copié` + check icon (1.5s) | n/a | n/a | n/a | silently no-ops if Clipboard API is unavailable (no error state surfaced — not a failure the user needs to act on) |
| Search input | placeholder text | n/a | accent outline | filled value reflected in the URL | n/a | n/a | n/a | n/a |
| Mobile menu toggle | closed (`Menu` icon, `aria-expanded="false"`) | n/a | accent outline | open (`X` icon, `aria-expanded="true"`, nav panel visible) | n/a | n/a | n/a | n/a |

Rows intentionally leave "Disabled"/"Loading" as n/a where no component in
this app has that state — adding it would be speculative. Explore's genuine
empty state ("no results") and the detail route's genuine error state
(real 404 via `notFound()`) are implemented and tested, not merely
designed on paper.
