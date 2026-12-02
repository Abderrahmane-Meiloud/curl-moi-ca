import {
  NavLinkSchema,
  type DashboardContent,
  type DemoStat,
  type ExploreContent,
  type ExploreDetailContent,
  type HelpContent,
  type HomeContent,
  type NavLink,
} from "./content.models";
import { contentRepository } from "./composition";
import { CURL_EXAMPLE_TEMPLATES, HELP_NOTES, HOME_NAV_LINKS, ROUTE_OVERVIEW, SITE_TAGLINE, SITE_TITLE } from "./content.fixtures";
import { DEFAULT_WIDTH } from "@/platform/terminal/text";

const NAV_LINKS = NavLinkSchema.array().parse(HOME_NAV_LINKS);

/**
 * Application layer: produces typed view models for both the HTML renderer
 * (React pages) and the terminal text renderer. Neither renderer should read
 * `content.fixtures.ts` directly; both go through here so there is exactly
 * one code path assembling page content. Depends on the repository only
 * through the `contentRepository` value imported from `composition.ts`
 * (typed as the `ContentRepository` contract), never on the concrete
 * `InMemoryContentRepository` implementation directly — and never on
 * terminal/web presentation (see `docs/DECISIONS.md`).
 *
 * Key figures (route/resource counts) are computed here from
 * `ROUTE_OVERVIEW` and the repository's real resource count — never
 * hardcoded — so they stay accurate as routes/resources change.
 */

function computeKeyFigures(resourceCount: number): DemoStat[] {
  const terminalRouteCount = ROUTE_OVERVIEW.filter((r) => r.hasTerminal).length;
  return [
    {
      id: "text-routes",
      label: "Routes avec texte intégral",
      value: String(terminalRouteCount),
      note: `sur ${ROUTE_OVERVIEW.length} routes au total (le reste est web uniquement)`,
    },
    {
      id: "terminal-width",
      label: "Largeur du terminal",
      value: String(DEFAULT_WIDTH),
      unit: "colonnes",
    },
    {
      id: "resources",
      label: "Ressources disponibles",
      value: String(resourceCount),
      note: "via /explore",
    },
  ];
}

/** Builds a real, copyable curl.exe command for the given public origin. */
function buildCurlCommand(origin: string, flags: string[], path: string): string {
  const url = `${origin}${path}`;
  const quotedUrl = path.includes("?") ? `"${url}"` : url;
  return ["curl.exe", ...flags, quotedUrl].join(" ");
}

/** Shared nav links, for pages (e.g. the playground) that need them without fetching a full view model. */
export function getNavLinks(): NavLink[] {
  return NAV_LINKS;
}

export async function getHomeContent(): Promise<HomeContent> {
  const resources = await contentRepository.getResources();

  return {
    title: SITE_TITLE,
    tagline: SITE_TAGLINE,
    intro:
      "curl-moi ça est une application unique avec deux représentations et une seule source de vérité. Un navigateur et curl, en demandant exactement la même URL, reçoivent la même information, adaptée à leur média.",
    stats: computeKeyFigures(resources.length),
    resources,
    navLinks: NAV_LINKS,
  };
}

export async function getHelpContent(origin: string): Promise<HelpContent> {
  const curlExamples = CURL_EXAMPLE_TEMPLATES.map((template) => ({
    label: template.label,
    command: buildCurlCommand(origin, template.flags, template.path),
  }));

  return {
    title: `${SITE_TITLE} — Aide`,
    intro:
      "Utilisez les commandes ci-dessous pour voir les deux représentations de cette application. Chaque commande cible la même URL publique que celle utilisée par le navigateur.",
    curlExamples,
    navLinks: NAV_LINKS,
    notes: HELP_NOTES,
  };
}

export async function getDashboardContent(): Promise<DashboardContent> {
  const resources = await contentRepository.getResources();

  const counts = new Map<string, number>();
  for (const resource of resources) {
    counts.set(resource.category, (counts.get(resource.category) ?? 0) + 1);
  }
  const categoryBreakdown = [...counts.entries()]
    .map(([category, count]) => ({ category, count }))
    .sort((a, b) => b.count - a.count || a.category.localeCompare(b.category));

  return {
    title: `${SITE_TITLE} — Tableau de bord`,
    intro: "Un aperçu agrégé des ressources par catégorie et des routes réellement exposées par cette application.",
    stats: computeKeyFigures(resources.length),
    categoryBreakdown,
    routes: ROUTE_OVERVIEW,
    navLinks: NAV_LINKS,
  };
}

export interface ExploreQuery {
  query?: string;
  category?: string;
}

export async function getExploreContent({ query = "", category }: ExploreQuery = {}): Promise<ExploreContent> {
  const allResources = await contentRepository.getResources();
  const categories = [...new Set(allResources.map((r) => r.category))].sort((a, b) =>
    a.localeCompare(b)
  );

  const normalizedQuery = query.trim().toLowerCase();
  const selectedCategory = category && categories.includes(category) ? category : null;

  const resources = allResources.filter((resource) => {
    const matchesCategory = !selectedCategory || resource.category === selectedCategory;
    const matchesQuery =
      normalizedQuery.length === 0 ||
      resource.title.toLowerCase().includes(normalizedQuery) ||
      resource.summary.toLowerCase().includes(normalizedQuery);
    return matchesCategory && matchesQuery;
  });

  return {
    title: `${SITE_TITLE} — Explorer`,
    intro: "Recherchez par mot-clé ou filtrez par catégorie ; l'état du filtre vit dans l'URL.",
    resources,
    categories,
    query,
    selectedCategory,
    totalCount: allResources.length,
    navLinks: NAV_LINKS,
  };
}

export async function getExploreDetailContent(id: string): Promise<ExploreDetailContent | null> {
  const resources = await contentRepository.getResources();
  const resource = resources.find((r) => r.id === id);
  if (!resource) return null;

  return {
    title: `${SITE_TITLE} — ${resource.title}`,
    resource,
    navLinks: NAV_LINKS,
  };
}
