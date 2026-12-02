/**
 * The single source of truth for which public GET/HEAD routes have a
 * terminal (plain-text) representation in this application. Generic/
 * framework-level HTTP dispatch concern — knows nothing about *what*
 * content those routes render (that's `modules/content/terminal/registry.ts`).
 *
 * Next's Proxy `matcher` must be a statically-analyzable array literal
 * (see the Next.js docs for `proxy.ts` — "matcher values need to be
 * constants so they can be statically analyzed at build-time"), so
 * `proxy.ts` cannot simply import `TERMINAL_PATHS` and spread it into
 * `config.matcher`. Instead, `proxy.ts` keeps its own literal array (using
 * the same `:id`-style pattern syntax Next's matcher itself supports for
 * the one dynamic route), and `tests/unit/architecture.test.ts` asserts
 * the two stay in sync.
 */
export const TERMINAL_PATHS = ["/", "/help", "/dashboard", "/explore", "/explore/:id", "/playground"] as const;

const EXACT_PATHS = new Set<string>(["/", "/help", "/dashboard", "/explore", "/playground"]);

/** Matches exactly one non-empty path segment after "/explore/" — safe, bounded parameter matching. */
const EXPLORE_DETAIL_PATTERN = /^\/explore\/([^/]+)$/;

export function isTerminalPath(pathname: string): boolean {
  if (EXACT_PATHS.has(pathname)) return true;
  return EXPLORE_DETAIL_PATTERN.test(pathname);
}

/** Maps an allowlisted public path to its internal terminal-response rewrite target. */
export function toTerminalRewritePath(pathname: string): string {
  return pathname === "/" ? "/terminal-response" : `/terminal-response${pathname}`;
}
