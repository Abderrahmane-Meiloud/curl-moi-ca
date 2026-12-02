import { SITE_NAME } from "@/config/site";
import { PLAYGROUND_ROUTES } from "@/modules/content/routes";
import { brandHeader, navigationCommandsBlock } from "@/modules/content/terminal/blocks";
import { composePage, DEFAULT_WIDTH, paragraph } from "@/platform/terminal/layout";

/**
 * `/playground` is web-focused (a side-by-side comparison needs a browser):
 * curl gets this short, honest notice plus real, copyable commands for the
 * routes the page compares.
 */
export function renderPlaygroundText(
  origin: string,
  width: number = DEFAULT_WIDTH,
  colors: boolean = true
): string {
  return composePage([
    brandHeader(SITE_NAME, "Bac à sable", width, colors),
    paragraph(
      "Cette page compare, côte à côte, le rendu navigateur et le rendu terminal réel d'une même page. Elle reste centrée sur le navigateur.",
      width
    ),
    navigationCommandsBlock(
      PLAYGROUND_ROUTES.map((route) => ({ label: route.label, href: route.path })),
      origin,
      width,
      colors
    ),
  ]);
}
