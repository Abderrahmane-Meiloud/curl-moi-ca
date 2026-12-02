import type { ExploreDetailContent } from "@/modules/content/content.models";
import { SITE_NAME } from "@/config/site";
import { brandHeader, navigationCommandsBlock, numberedSection } from "@/modules/content/terminal/blocks";
import { composePage, DEFAULT_WIDTH, keyValueRows, paragraph } from "@/platform/terminal/layout";

export function renderExploreDetailText(
  content: ExploreDetailContent,
  origin: string,
  width: number = DEFAULT_WIDTH,
  colors: boolean = true
): string {
  return composePage(
    [
      brandHeader(SITE_NAME, content.resource.title, width, colors),
      numberedSection(
        1,
        "Détail",
        [...keyValueRows([{ key: "Catégorie", value: content.resource.category }], width), "", ...paragraph(content.resource.summary, width)],
        width,
        colors
      ),
      numberedSection(
        2,
        "Navigation",
        navigationCommandsBlock(content.navLinks, origin, width, colors),
        width,
        colors
      ),
    ]
  );
}
