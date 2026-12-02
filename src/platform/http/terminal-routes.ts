/**
 * Generic, feature-agnostic route matching for terminal content negotiation.
 * Knows nothing about *which* routes exist (that is the feature-owned
 * catalog, `modules/content/routes.ts`) or what they render
 * (`modules/content/terminal/registry.ts`); callers pass the patterns in.
 *
 * Pattern syntax is Next.js-style: `[name]` matches exactly one non-empty
 * path segment. Matching is exact and case-sensitive — no prefix matching.
 */

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Returns the captured params if `pathname` matches `pattern`, otherwise null. */
export function matchRoutePattern(pattern: string, pathname: string): Record<string, string> | null {
  const names: string[] = [];
  const source = pattern
    .split("/")
    .map((segment) => {
      const param = /^\[([A-Za-z][A-Za-z0-9_]*)\]$/.exec(segment);
      if (!param) return escapeRegExp(segment);
      names.push(param[1]);
      return "([^/]+)";
    })
    .join("/");
  const match = new RegExp(`^${source}$`).exec(pathname);
  if (!match) return null;
  return Object.fromEntries(names.map((name, index) => [name, match[index + 1]]));
}

export function isTerminalPath(pathname: string, patterns: readonly string[]): boolean {
  return patterns.some((pattern) => matchRoutePattern(pattern, pathname) !== null);
}

/**
 * True for paths that look like a static file (last segment has an
 * extension, e.g. `/icon.png`, `/favicon.ico`). Such requests are never
 * rewritten, so assets keep their normal framework behavior and 404.
 */
export function isStaticAssetPath(pathname: string): boolean {
  const lastSegment = pathname.slice(pathname.lastIndexOf("/") + 1);
  return /\.[A-Za-z0-9]+$/.test(lastSegment);
}

/** Maps a public path to its internal terminal-response rewrite target. */
export function toTerminalRewritePath(pathname: string): string {
  return pathname === "/" ? "/terminal-response" : `/terminal-response${pathname}`;
}
