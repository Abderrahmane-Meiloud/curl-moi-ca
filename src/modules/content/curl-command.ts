/**
 * Copyable shell commands shown to users (web and terminal).
 *
 * The default binary is plain `curl`, which works on Linux, macOS and
 * Windows 10+ cmd.exe. Windows PowerShell 5.1 aliases `curl` to
 * `Invoke-WebRequest`; those users run `curl.exe` instead (documented in
 * the help page and README).
 */
export const CURL_BINARY = "curl";

/** Builds a copyable command for the given public origin. URLs with a query are quoted. */
export function buildCurlCommand(origin: string, flags: readonly string[], path: string): string {
  const url = `${origin}${path}`;
  const quotedUrl = path.includes("?") ? `"${url}"` : url;
  return [CURL_BINARY, ...flags, quotedUrl].join(" ");
}
