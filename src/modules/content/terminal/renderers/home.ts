import type { HomeContent } from "@/modules/content/content.models";
import { SITE_NAME } from "@/config/site";
import {
  brandHeader,
  introBlock,
  navigationCommandsBlock,
  numberedSection,
  resourcesList,
  statsTable,
} from "@/modules/content/terminal/blocks";
import { composePage, DEFAULT_WIDTH } from "@/platform/terminal/layout";

export function renderHomeText(
  content: HomeContent,
  origin: string,
  width: number = DEFAULT_WIDTH,
  colors: boolean = true
): string {
  return composePage(
    [
      brandHeader(SITE_NAME, "Accueil", width, colors),
      numberedSection(
        1,
        "Présentation",
        [...introBlock(content.tagline, width), "", ...introBlock(content.intro, width)],
        width,
        colors
      ),
      numberedSection(2, "Chiffres clés", statsTable(content.stats, width), width, colors),
      numberedSection(3, "Ressources", resourcesList(content.resources, width), width, colors),
      numberedSection(
        4,
        "Navigation",
        navigationCommandsBlock(content.navLinks, origin, width, colors),
        width,
        colors
      ),
    ]
  );
}
