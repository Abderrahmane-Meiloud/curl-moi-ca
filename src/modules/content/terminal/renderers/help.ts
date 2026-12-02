import type { HelpContent } from "@/modules/content/content.models";
import { SITE_NAME } from "@/config/site";
import {
  brandHeader,
  curlExamplesBlock,
  introBlock,
  navigationCommandsBlock,
  notesList,
  numberedSection,
} from "@/modules/content/terminal/blocks";
import { composePage, DEFAULT_WIDTH } from "@/platform/terminal/layout";

export function renderHelpText(
  content: HelpContent,
  origin: string,
  width: number = DEFAULT_WIDTH,
  colors: boolean = true
): string {
  return composePage(
    [
      brandHeader(SITE_NAME, "Aide", width, colors),
      numberedSection(1, "Présentation", introBlock(content.intro, width), width, colors),
      numberedSection(2, "Essayez par vous-même", curlExamplesBlock(content.curlExamples, width, colors), width, colors),
      numberedSection(3, "Remarques", notesList(content.notes, width), width, colors),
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
