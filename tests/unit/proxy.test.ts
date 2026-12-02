import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { config, proxy } from "@/proxy";

const CURL = { "user-agent": "curl/8.5.0", accept: "*/*" };
const BROWSER = { "user-agent": "Mozilla/5.0", accept: "text/html,application/xhtml+xml,*/*;q=0.8" };

function run(path: string, headers: Record<string, string>, method = "GET") {
  const response = proxy(new NextRequest(`http://localhost:3000${path}`, { method, headers }));
  return {
    rewrite: response.headers.get("x-middleware-rewrite"),
    passthrough: response.headers.get("x-middleware-next") === "1",
    cacheControl: response.headers.get("cache-control"),
  };
}

describe("proxy (real NextRequest)", () => {
  it("rewrites a known route for curl, preserving the query string", () => {
    expect(run("/help?color=never", CURL).rewrite).toBe("http://localhost:3000/terminal-response/help?color=never");
  });

  it("D1: rewrites an UNKNOWN route for curl to the terminal handler (so it gets a text 404, not HTML)", () => {
    expect(run("/nope", CURL).rewrite).toBe("http://localhost:3000/terminal-response/nope");
    expect(run("/help/extra", CURL).rewrite).toBe("http://localhost:3000/terminal-response/help/extra");
  });

  it("D1: leaves unknown routes untouched for browsers (normal HTML 404)", () => {
    const result = run("/nope", BROWSER);
    expect(result.rewrite).toBeNull();
    expect(result.passthrough).toBe(true);
  });

  it("D1: never rewrites static-asset-looking paths, even for curl", () => {
    for (const path of ["/icon.png", "/favicon.ico", "/robots.txt"]) {
      const result = run(path, CURL);
      expect(result.rewrite).toBeNull();
      expect(result.passthrough).toBe(true);
    }
  });

  it("forces no-store for browsers on known routes without rewriting", () => {
    const result = run("/dashboard", BROWSER);
    expect(result.rewrite).toBeNull();
    expect(result.cacheControl).toBe("no-store");
  });

  it("passes non-GET/HEAD methods through untouched, even for curl", () => {
    expect(run("/nope", CURL, "POST").rewrite).toBeNull();
    expect(run("/help", CURL, "POST").rewrite).toBeNull();
  });

  it("rewrites HEAD like GET", () => {
    expect(run("/nope", CURL, "HEAD").rewrite).toBe("http://localhost:3000/terminal-response/nope");
  });

  it("excludes framework internals and the internal handler via the matcher", () => {
    const pattern = new RegExp(`^${config.matcher[0]}$`);
    expect(pattern.test("/")).toBe(true);
    expect(pattern.test("/nope")).toBe(true);
    expect(pattern.test("/_next/static/chunks/a.js")).toBe(false);
    expect(pattern.test("/terminal-response/help")).toBe(false);
  });
});
