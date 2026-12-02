/**
 * Generic, feature-agnostic helpers for building a terminal (plain-text)
 * HTTP response: the headers every terminal response needs, and the body
 * for a terminal route that doesn't exist. Used by
 * `src/app/terminal-response/[[...path]]/route.ts`, which combines these
 * with the feature-owned dispatch table
 * (`modules/content/terminal/registry.ts`) to produce an actual response.
 */

export const TERMINAL_NOT_FOUND_BODY = "404 Not Found\n\nThis route does not exist. See /help for the available routes.\n";

export function buildTerminalHeaders(): Headers {
  const headers = new Headers();
  headers.set("Content-Type", "text/plain; charset=utf-8");
  headers.set("Cache-Control", "no-store");
  headers.set("Vary", "Accept, User-Agent");
  return headers;
}
