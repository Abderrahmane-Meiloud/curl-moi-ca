import type { DashboardContent } from "@/modules/content/content.models";
import { SITE_NAME } from "@/config/site";
import {
  brandHeader,
  categoryBreakdownTable,
  introBlock,
  navigationCommandsBlock,
  numberedSection,
  routesTable,
  statsTable,
} from "@/modules/content/terminal/blocks";
import { composePage, DEFAULT_WIDTH } from "@/platform/terminal/layout";

export function renderDashboardText(
  content: DashboardContent,
  origin: string,
  width: number = DEFAULT_WIDTH,
  colors: boolean = true
): string {
  return composePage(
    [
      brandHeader(SITE_NAME, "Tableau de bord", width, colors),
      numberedSection(1, "Présentation", introBlock(content.intro, width), width, colors),
      numberedSection(2, "Chiffres clés", statsTable(content.stats, width), width, colors),
      numberedSection(3, "Ressources par catégorie", categoryBreakdownTable(content.categoryBreakdown, width), width, colors),
      numberedSection(4, "Routes de l'application", routesTable(content.routes, width), width, colors),
      numberedSection(
        5,
        "Navigation",
        navigationCommandsBlock(content.navLinks, origin, width, colors),
        width,
        colors
      ),
    ]
  );
}
