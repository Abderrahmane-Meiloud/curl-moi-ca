import type { PlaygroundRoute } from "@/modules/content/content.models";
import { getDashboardContent, getExploreContent, getHelpContent, getHomeContent } from "@/modules/content/content.service";
import { renderDashboardText } from "@/modules/content/terminal/renderers/dashboard";
import { renderExploreText } from "@/modules/content/terminal/renderers/explore";
import { renderHelpText } from "@/modules/content/terminal/renderers/help";
import { renderHomeText } from "@/modules/content/terminal/renderers/home";
import { brandHeader, navigationCommandsBlock } from "@/modules/content/terminal/blocks";
import { composePage, DEFAULT_WIDTH, paragraph } from "@/platform/terminal/layout";

/**
 * The playground page needs BOTH a view model (application) AND rendered
 * terminal text (presentation) for the same route, side by side. That
 * combination is deliberately kept out of `content.service.ts`
 * (application must not depend on terminal presentation — see
 * docs/DECISIONS.md), so it lives here instead: a presentation-layer file
 * that is allowed to depend on both.
 */
export const PLAYGROUND_ROUTES: PlaygroundRoute[] = [
  { key: "home", label: "Accueil", path: "/" },
  { key: "dashboard", label: "Tableau de bord", path: "/dashboard" },
  { key: "explore", label: "Explorer", path: "/explore" },
  { key: "help", label: "Aide", path: "/help" },
];

export async function getPlaygroundTerminalText(
  key: string,
  origin: string,
  width: number = DEFAULT_WIDTH,
  colors: boolean = true
): Promise<string | null> {
  switch (key) {
    case "home":
      return renderHomeText(await getHomeContent(), origin, width, colors);
    case "dashboard":
      return renderDashboardText(await getDashboardContent(), origin, width, colors);
    case "explore":
      return renderExploreText(await getExploreContent(), origin, width, colors);
    case "help":
      return renderHelpText(await getHelpContent(origin), origin, width, colors);
    default:
      return null;
  }
}

/**
 * `/playground` itself is web-focused (side-by-side comparison needs a
 * browser) — curl gets this short, honest explanation instead of the
 * interactive page's raw HTML, plus real, copyable curl commands for the
 * routes it compares.
 */
export function renderPlaygroundTerminalNotice(
  origin: string,
  width: number = DEFAULT_WIDTH,
  colors: boolean = true
): string {
  return composePage(
    [
      brandHeader("curl-moi ça", "Bac à sable", width, colors),
      [
        ...paragraph(
          "Cette page compare, côte à côte, le rendu navigateur et le rendu terminal réel d'une même page. Elle reste centrée sur le navigateur.",
          width
        ),
      ],
      navigationCommandsBlock(PLAYGROUND_ROUTES.map((r) => ({ label: r.label, href: r.path })), origin, width, colors),
    ],
    width
  );
}
