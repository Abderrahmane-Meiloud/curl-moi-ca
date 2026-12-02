import {
  getDashboardContent,
  getExploreContent,
  getExploreDetailContent,
  getHelpContent,
  getHomeContent,
} from "@/modules/content/content.service";
import { CONTENT_ROUTES, type ContentRouteId } from "@/modules/content/routes";
import { renderDashboardText } from "@/modules/content/terminal/renderers/dashboard";
import { renderExploreDetailText } from "@/modules/content/terminal/renderers/explore-detail";
import { renderExploreText } from "@/modules/content/terminal/renderers/explore";
import { renderHelpText } from "@/modules/content/terminal/renderers/help";
import { renderHomeText } from "@/modules/content/terminal/renderers/home";
import { renderPlaygroundTerminalNotice } from "@/modules/content/terminal/playground-routes";
import { matchRoutePattern } from "@/platform/http/terminal-routes";

/**
 * Feature-owned dispatch: maps a `/terminal-response/[[...path]]` path key
 * to the terminal text for that page, or `null` for "not found" (the route
 * handler turns that into a text/plain 404). Keys mirror the public path
 * with the leading slash stripped (`""` for `/`, `"help"` for `/help`).
 *
 * Which routes exist comes from the catalog (`../routes.ts`); `RENDERERS`
 * is typed `Record<ContentRouteId, …>`, so adding a catalog route without a
 * renderer is a compile error.
 */

export interface TerminalRequestOptions {
  origin: string;
  colors: boolean;
}

interface RenderContext extends TerminalRequestOptions {
  params: Record<string, string>;
  searchParams: URLSearchParams;
}

const RENDERERS: Record<ContentRouteId, (context: RenderContext) => Promise<string | null>> = {
  home: async ({ origin, colors }) => renderHomeText(await getHomeContent(), origin, undefined, colors),
  help: async ({ origin, colors }) => renderHelpText(await getHelpContent(origin), origin, undefined, colors),
  dashboard: async ({ origin, colors }) =>
    renderDashboardText(await getDashboardContent(), origin, undefined, colors),
  explore: async ({ origin, colors, searchParams }) =>
    renderExploreText(
      await getExploreContent({
        query: searchParams.get("q") ?? "",
        category: searchParams.get("category") ?? undefined,
      }),
      origin,
      undefined,
      colors
    ),
  "explore-detail": async ({ origin, colors, params }) => {
    const detail = await getExploreDetailContent(params.id);
    return detail ? renderExploreDetailText(detail, origin, undefined, colors) : null;
  },
  playground: async ({ origin, colors }) => renderPlaygroundTerminalNotice(origin, undefined, colors),
};

export async function resolveContentTerminalText(
  key: string,
  searchParams: URLSearchParams,
  { origin, colors }: TerminalRequestOptions
): Promise<string | null> {
  const pathname = `/${key}`;
  for (const route of CONTENT_ROUTES) {
    const params = matchRoutePattern(route.path, pathname);
    if (params) return RENDERERS[route.id]({ origin, colors, params, searchParams });
  }
  return null;
}
