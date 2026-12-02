import {
  getDashboardContent,
  getExploreContent,
  getExploreDetailContent,
  getHelpContent,
  getHomeContent,
} from "@/modules/content/content.service";
import { renderDashboardText } from "@/modules/content/terminal/renderers/dashboard";
import { renderExploreDetailText } from "@/modules/content/terminal/renderers/explore-detail";
import { renderExploreText } from "@/modules/content/terminal/renderers/explore";
import { renderHelpText } from "@/modules/content/terminal/renderers/help";
import { renderHomeText } from "@/modules/content/terminal/renderers/home";
import { renderPlaygroundTerminalNotice } from "@/modules/content/terminal/playground-routes";

/**
 * Feature-owned dispatch: maps a `/terminal-response/[[...path]]` path key
 * to the terminal text for that page, or `null` for "not found" (the route
 * handler turns that into a 404). Keys mirror the public path with the
 * leading slash stripped (`""` for `/`, `"help"` for `/help`, `"explore/x"`
 * for `/explore/x`). Consumed by
 * `src/app/terminal-response/[[...path]]/route.ts`, which stays a thin
 * framework adapter.
 *
 * `CONTENT_TERMINAL_KEYS` lists the same keys as plain strings (using
 * `"explore/:id"` for the dynamic family) purely so
 * `tests/unit/architecture.test.ts` can assert they correspond 1:1 with
 * `platform/http/terminal-routes.ts`'s `TERMINAL_PATHS` and `proxy.ts`'s
 * `config.matcher` — the *behavior* of the dynamic case is tested directly
 * against `resolveContentTerminalText()` itself, not just the key list.
 */
export const CONTENT_TERMINAL_KEYS = ["", "help", "dashboard", "explore", "explore/:id", "playground"];

export interface TerminalRequestOptions {
  origin: string;
  colors: boolean;
}

export async function resolveContentTerminalText(
  key: string,
  searchParams: URLSearchParams,
  { origin, colors }: TerminalRequestOptions
): Promise<string | null> {
  if (key === "") {
    return renderHomeText(await getHomeContent(), origin, undefined, colors);
  }
  if (key === "help") {
    return renderHelpText(await getHelpContent(origin), origin, undefined, colors);
  }
  if (key === "dashboard") {
    return renderDashboardText(await getDashboardContent(), origin, undefined, colors);
  }
  if (key === "explore") {
    const content = await getExploreContent({
      query: searchParams.get("q") ?? "",
      category: searchParams.get("category") ?? undefined,
    });
    return renderExploreText(content, origin, undefined, colors);
  }
  if (key === "playground") {
    return renderPlaygroundTerminalNotice(origin, undefined, colors);
  }
  if (key.startsWith("explore/")) {
    const id = key.slice("explore/".length);
    if (!id) return null;
    const detail = await getExploreDetailContent(id);
    return detail ? renderExploreDetailText(detail, origin, undefined, colors) : null;
  }
  return null;
}
