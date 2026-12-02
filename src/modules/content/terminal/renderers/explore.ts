import type { ExploreContent } from "@/modules/content/content.models";
import { SITE_NAME } from "@/config/site";
import {
  brandHeader,
  exploreSummaryLine,
  introBlock,
  navigationCommandsBlock,
  numberedSection,
  resourcesList,
} from "@/modules/content/terminal/blocks";
import { composePage, DEFAULT_WIDTH, paragraph } from "@/platform/terminal/layout";

export function renderExploreText(
  content: ExploreContent,
  origin: string,
  width: number = DEFAULT_WIDTH,
  colors: boolean = true
): string {
  const categoriesLine = paragraph(`Catégories disponibles : ${content.categories.join(", ")}.`, width);

  return composePage(
    [
      brandHeader(SITE_NAME, "Explorer", width, colors),
      numberedSection(
        1,
        "Présentation",
        [
          ...introBlock(content.intro, width),
          ...categoriesLine,
          ...exploreSummaryLine(content.query, content.selectedCategory, content.resources.length, content.totalCount, width),
        ],
        width,
        colors
      ),
      numberedSection(2, "Résultats", resourcesList(content.resources, width), width, colors),
      numberedSection(
        3,
        "Navigation",
        navigationCommandsBlock(content.navLinks, origin, width, colors),
        width,
        colors
      ),
    ]
  );
}
