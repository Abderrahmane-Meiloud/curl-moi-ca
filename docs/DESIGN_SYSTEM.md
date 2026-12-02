# DUALIS — Design System (Phase 02)

Warm editorial direction, inspired by (not copied from) the Othila Academy
reference site. This document records what was actually observed vs.
estimated, and specifies the resulting token system so it can be reused
consistently and audited later.

## Reference inspection — what was actually observed

`https://othila-academy.com` was fetched for inspection (via an isolated
fetch, not a logged-in browser session — no access controls were bypassed).
The fetch succeeded (HTTP 200, real server-rendered HTML, ~12,800
characters) but the tool available in this session converts pages to
Markdown, stripping `<head>`, `<link>`, `<style>` blocks, inline `style`
attributes, and CSS custom properties in the process. **No hex/CSS color,
font-family, border-radius, or box-shadow value could be directly read from
the live site in this session** — this is an honest, disclosed tooling
limitation, not a claim that those values don't exist.

What *was* observed reliably (structure, from the rendered text):

- Header with a 4-item nav, a primary CTA button, and a mobile menu variant
  in the markup.
- Hero: H1 tagline, intro paragraph, one CTA, a 4-figure stat row.
- Two audience cards (two-column).
- A catalogue section: heading + subtitle, a row of filter chips, a 3-column
  grid of 6 cards (each with a category tag, title, meta line, price lines,
  a CTA button), plus a banner card and a teaser card.
- A 3-step numbered process section.
- A trainer profile section with a definition list.
- A "trusted by" logo/name list.
- A certification/funding section with a check-marked list.
- A team section (3-card grid).
- An FAQ (9 Q/A pairs as headings).
- A footer with 3 link columns + contact/social/legal.

This structure (not its copy or branding) informed DUALIS's own card-grid,
filter-chip, and stat-row patterns on `/`, `/dashboard`, and `/explore` —
original content and layout, not a clone.

**Colors actually used in DUALIS are the brief's own estimated values**
(`#351306`, `#65260F`, `#FF6534`, `#F4EDEA`, `#FCF8F4`, `#FFFFFF`),
explicitly labeled as estimates per the brief's own fallback instruction,
adjusted only where WCAG contrast required a safer shade (see below).

## Color tokens

Defined as CSS custom properties in `src/app/globals.css`, mapped into
Tailwind v4 via `@theme inline` (so `bg-background`, `text-accent`, etc.
are ordinary utility classes — no arbitrary values needed in components).

| Token | Light | Dark | Role |
|---|---|---|---|
| `--color-background` | `#f4ede6` | `#1d0f07` | Page background (the brief's `#F4EDEA` estimate, background-tuned) |
| `--color-surface` | `#fcf8f2` | `#2a160c` | Card/panel background (the brief's `#FCF8F4` estimate) |
| `--color-foreground` | `#351306` | `#f4ede6` | Primary text (the brief's `#351306` estimate) |
| `--color-muted` | `#7a5a47` | `#c9af9e` | Secondary text |
| `--color-border` | `#e3d6c9` | `#44281c` | Thin warm borders |
| `--color-accent` | `#a8390f` | `#ff8a5c` | **Text-safe** burnt orange — links, labels, icons, borders |
| `--color-accent-vivid` | `#ff6534` | `#ff6534` | **Background-only** burnt orange (the brief's `#FF6534` estimate, used verbatim) — buttons, hero gradient end, active-filter tint |
| `--color-accent-foreground` | `#2a1206` | `#1d0f07` | Dark-ink text *on* `accent-vivid` backgrounds |
| `--color-hero-from` / `--color-hero-to` | `#351306` → `#65260f` | `#170b05` → `#3d1709` | The brief's explicit "deep brown gradient hero" (`#351306`, `#65260F` used verbatim in light mode) |
| `--color-hero-foreground` / `--color-hero-muted` | `#f4ede6` / `#e3cfc2` | same | Text *on* the hero, constant regardless of color scheme (the hero is always dark) |
| `--shadow-card` | soft, two-layer, ink-tinted | darker variant | "Restrained shadows" — used on cards, never on body text containers |

### Why two accent tokens, and why `#FF6534` was adjusted for text

The brief's estimated `#FF6534` measured at only **~2.6:1** contrast against
the cream background and **~2.9:1** with white text on top of it — both
fail WCAG AA (4.5:1 for normal text). Rather than silently using an
inaccessible color or discarding the brief's estimate, the design keeps
`#FF6534` **verbatim** as `--color-accent-vivid` (backgrounds only, always
paired with dark-ink `--color-accent-foreground` text, which measures
**~5.7:1** against it), and introduces a separately-computed, darker,
text-safe `--color-accent` (`#A8390F`, **~5.6:1** against the cream
background) for anywhere accent is used as *text* (links, category labels,
borders). Both are visibly "burnt orange"; neither silently fails
accessibility. Contrast ratios above were computed via the standard WCAG
relative-luminance formula against this project's actual token values.

## Typography

```
--font-serif: "Iowan Old Style", "Palatino Linotype", "Georgia", "Times New Roman", serif;
--font-sans:  -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
--font-mono:  ui-monospace, "SFMono-Regular", Consolas, "Liberation Mono", Menlo, monospace;
```

Local/system stacks only (unchanged from Phase 01) — no external font
fetch at build time, per the explicit requirement. Serif for headings
(`font-serif`, e.g. `text-3xl`/`text-4xl`/`text-5xl` on `h1`, `text-2xl`
on section `h2`), sans for body copy, mono for terminal/code examples
(`CodeBlock`, the Playground's terminal pane).

## Spacing, grids, breakpoints

- Section rhythm: `py-10` between sections (`Section` component), `py-16`/
  `py-24` for page-level vertical padding, generous `gap-4`/`gap-6` in
  grids — "editorial" spacing rather than dense SaaS spacing.
- Containers: `max-w-5xl` for wide pages (Home, Dashboard, Explore,
  Playground uses `max-w-6xl` for its two-pane layout), `max-w-3xl` for
  reading-width pages (Help, resource detail).
- Grids: `sm:grid-cols-3` (stats), `sm:grid-cols-2` (resource cards),
  `lg:grid-cols-2` (Playground's two panes).
- Breakpoint: Tailwind's default `sm` (640px) is the one breakpoint this
  project relies on directly — it's where the header switches from the
  mobile hamburger menu to the full desktop nav (`hidden sm:flex` /
  `sm:hidden`), and where grids go from one to two/three columns.
- Radii: `rounded-md` (6px) and `rounded-lg` (8px) throughout, `rounded-full`
  only for pills (badge, filter chips) — "modest radii," no `rounded-xl`/
  `rounded-2xl` bubble-chrome.
- Shadows: `shadow-[var(--shadow-card)]` on cards/tables/code blocks only —
  never on body text, nav, or buttons' resting state — "restrained."

## Accessible contrast

See the color-token table above for the two accent-contrast computations.
Body text (`--color-foreground` on `--color-background`) and muted text
(`--color-muted` on `--color-background`/`--color-surface`) both exceed
7:1 and 4.5:1 respectively in both color schemes (computed the same way).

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
Playwright (`copyButton.focus()` / `toBeFocused()` in both the unit-style
"Help" e2e tests and implicitly through every `click()` on a `Link`/
`button` across the e2e suite, which relies on real keyboard-reachable
roles, not synthetic coordinates).

## Reduced motion

Unchanged from Phase 01 — a single `prefers-reduced-motion: reduce` block
collapses all animation/transition durations to near-zero and disables
smooth scrolling. Phase 02-06 added exactly one CSS transition
(`transition-opacity`/`transition-colors` on buttons/links for hover
states) and zero animations, so the surface this rule needs to cover
stayed small and auditable.

## Component states (the "eight states" a reusable component should define)

| Component | Default | Hover | Focus-visible | Active/selected | Disabled | Loading | Empty | Error |
|---|---|---|---|---|---|---|---|---|
| Nav link | `text-muted` | `text-foreground` | accent outline | `aria-current` (home page's own "Home"/"Help" are not marked current; filter chips and Playground tabs are) | n/a | n/a | n/a | n/a |
| Filter chip (`/explore`) | `border-border text-muted` | `border-accent text-foreground` | accent outline | `border-accent bg-accent-vivid/10 text-accent` + `aria-current="true"` | n/a | n/a | "Aucune ressource…" empty-state message | n/a |
| Playground tab | `border-border text-muted` | `border-accent text-foreground` | accent outline | same active style + `aria-selected="true"` | n/a | n/a | n/a | n/a |
| Copy button | `Copier` + copy icon | `border-accent text-foreground` | accent outline | `Copié` + check icon (1.5s) | n/a | n/a | n/a | silently no-ops if Clipboard API is unavailable (no error state surfaced — not a failure the user needs to act on) |
| Search input | placeholder text | n/a | accent outline | filled value reflected in the URL | n/a | n/a | n/a | n/a |
| Mobile menu toggle | closed (`Menu` icon, `aria-expanded="false"`) | n/a | accent outline | open (`X` icon, `aria-expanded="true"`, nav panel visible) | n/a | n/a | n/a | n/a |

Rows intentionally leave "Disabled"/"Loading" as n/a where no component in
this demo has that state — adding it would be speculative. Explore's
genuine empty state ("no results") and the detail route's genuine error
state (real 404 via `notFound()`) are implemented and tested, not merely
designed on paper.
