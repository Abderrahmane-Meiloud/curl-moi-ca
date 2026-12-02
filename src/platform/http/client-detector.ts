/**
 * Pure HTTP content-negotiation logic for curl-moi ça.
 *
 * Decides, for a single request, whether the terminal (text/plain) or the
 * browser (text/html) representation should be served. This module has no
 * dependency on Next.js types so it stays trivially unit-testable; `proxy.ts`
 * adapts a real `Headers` object to the plain shape used here.
 *
 * Precedence (highest to lowest):
 *   1. An explicit, higher-scoring Accept preference for one representation
 *      over the other (including an explicit `q=0` exclusion) always wins,
 *      regardless of User-Agent. This protects deliberate browser requests
 *      for HTML and deliberate scripted requests for text/plain.
 *   2. A tie between the two representations (including a missing Accept
 *      header, or a bare wildcard Accept) falls back to User-Agent sniffing
 *      for a standard curl client (`curl/<version>`, case-insensitive).
 *   3. Anything else defaults to HTML, the safe browser-compatible choice.
 *
 * A bare wildcard Accept header is NOT by itself treated as "this is
 * curl" — it only produces a tie, which is then resolved by User-Agent.
 * A non-curl client sending a wildcard Accept still receives HTML.
 */

export interface AcceptEntry {
  type: string;
  subtype: string;
  q: number;
}

export interface NegotiationHeaders {
  accept?: string | null;
  userAgent?: string | null;
}

export interface NegotiationResult {
  wantsTerminal: boolean;
  reason: string;
}

const DEFAULT_Q = 1;
const CURL_USER_AGENT_PATTERN = /\bcurl\//i;

/** Parses an `Accept` header into media-range entries. Malformed ranges are skipped. */
export function parseAcceptHeader(header: string | null | undefined): AcceptEntry[] {
  if (!header || header.trim() === "") return [];

  const entries: AcceptEntry[] = [];

  for (const rawPart of header.split(",")) {
    const part = rawPart.trim();
    if (!part) continue;

    const segments = part.split(";").map((segment) => segment.trim());
    const typePart = segments[0];
    const slashIndex = typePart.indexOf("/");
    if (slashIndex <= 0 || slashIndex === typePart.length - 1) continue; // malformed, skip

    const type = typePart.slice(0, slashIndex).trim().toLowerCase();
    const subtype = typePart
      .slice(slashIndex + 1)
      .trim()
      .toLowerCase();
    if (!type || !subtype) continue;

    let q = DEFAULT_Q;
    for (const param of segments.slice(1)) {
      const eq = param.indexOf("=");
      if (eq === -1) continue;
      const key = param.slice(0, eq).trim().toLowerCase();
      if (key !== "q") continue;
      const value = param.slice(eq + 1).trim();
      const parsed = Number.parseFloat(value);
      q = Number.isFinite(parsed) ? Math.min(1, Math.max(0, parsed)) : DEFAULT_Q;
    }

    entries.push({ type, subtype, q });
  }

  return entries;
}

/** 2 = exact match, 1 = type/*, 0 = wildcard, -1 = no match. */
function specificity(entry: AcceptEntry, type: string, subtype: string): number {
  if (entry.type === type && entry.subtype === subtype) return 2;
  if (entry.type === type && entry.subtype === "*") return 1;
  if (entry.type === "*" && entry.subtype === "*") return 0;
  return -1;
}

/** Quality value in [0,1] for how well `entries` accepts `type/subtype`. */
export function acceptQuality(entries: AcceptEntry[], type: string, subtype: string): number {
  if (entries.length === 0) return DEFAULT_Q; // no Accept header at all: everything acceptable

  let bestSpecificity = -1;
  let bestQ: number | null = null;

  for (const entry of entries) {
    const score = specificity(entry, type, subtype);
    if (score === -1) continue;
    if (score > bestSpecificity) {
      bestSpecificity = score;
      bestQ = entry.q;
    } else if (score === bestSpecificity && bestQ !== null) {
      bestQ = Math.max(bestQ, entry.q);
    }
  }

  return bestQ ?? 0; // present but never matched (not even */*) => not acceptable
}

export function isCurlUserAgent(userAgent: string | null | undefined): boolean {
  return CURL_USER_AGENT_PATTERN.test(userAgent ?? "");
}

export function detectPreferredRepresentation(headers: NegotiationHeaders): NegotiationResult {
  const entries = parseAcceptHeader(headers.accept);
  const htmlQ = acceptQuality(entries, "text", "html");
  const plainQ = acceptQuality(entries, "text", "plain");
  const isCurl = isCurlUserAgent(headers.userAgent);

  if (htmlQ === 0 && plainQ === 0) {
    return {
      wantsTerminal: false,
      reason: "neither text/html nor text/plain is explicitly acceptable; defaulting to HTML",
    };
  }

  if (plainQ > htmlQ) {
    return {
      wantsTerminal: true,
      reason: "Accept header explicitly prefers text/plain over text/html",
    };
  }

  if (htmlQ > plainQ) {
    return {
      wantsTerminal: false,
      reason: "Accept header explicitly prefers text/html over text/plain",
    };
  }

  if (isCurl) {
    return {
      wantsTerminal: true,
      reason: "curl User-Agent detected with no explicit Accept preference",
    };
  }

  return {
    wantsTerminal: false,
    reason: "no explicit preference and no curl User-Agent; defaulting to HTML",
  };
}

/** Adapter for real `Headers` instances (Next.js request headers). */
export function shouldServeTerminal(headers: Headers): boolean {
  return detectPreferredRepresentation({
    accept: headers.get("accept"),
    userAgent: headers.get("user-agent"),
  }).wantsTerminal;
}
