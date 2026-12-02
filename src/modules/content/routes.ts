/**
 * The single authoritative catalog of curl-moi ça's public page routes.
 *
 * Everything that needs to know "which routes exist" derives from this list:
 * the Proxy's terminal allowlist, the terminal dispatch registry, the
 * dashboard route table, the navigation links and the playground tabs.
 * Next.js still discovers pages from the filesystem (`src/app/**`); a test
 * (`tests/unit/architecture.test.ts`) asserts every catalog entry has a
 * matching `page.tsx`, so the two cannot drift silently.
 *
 * Dependency-free on purpose (enforced by `scripts/check-architecture.mjs`)
 * so `proxy.ts`, the service and the renderers can all import it.
 *
 * Path syntax: Next.js style — `[id]` is exactly one non-empty segment.
 */

export type ContentRouteId = "home" | "dashboard" | "explore" | "explore-detail" | "help" | "playground";

export interface ContentRoute {
  id: ContentRouteId;
  path: string;
  label: string;
  description: string;
  /**
   * "full": curl receives the page's real content.
   * "notice": curl receives a short text notice (the page itself is web-focused).
   */
  terminal: "full" | "notice";
  /** Position in the main navigation, or omitted when not listed there. */
  navOrder?: number;
  /** Listed as a selectable route in the playground comparison. */
  playground?: boolean;
}

export const CONTENT_ROUTES: readonly ContentRoute[] = [
  {
    id: "home",
    path: "/",
    label: "Accueil",
    description: "Présentation et chiffres clés.",
    terminal: "full",
    navOrder: 1,
    playground: true,
  },
  {
    id: "dashboard",
    path: "/dashboard",
    label: "Tableau de bord",
    description: "Résumé agrégé des ressources et des routes.",
    terminal: "full",
    navOrder: 2,
    playground: true,
  },
  {
    id: "explore",
    path: "/explore",
    label: "Explorer",
    description: "Liste de ressources, recherche et filtre par catégorie.",
    terminal: "full",
    navOrder: 3,
    playground: true,
  },
  {
    id: "explore-detail",
    path: "/explore/[id]",
    label: "Détail d'une ressource",
    description: "Fiche détaillée d'une ressource, avec vraie 404 si inconnue.",
    terminal: "full",
  },
  {
    id: "help",
    path: "/help",
    label: "Aide",
    description: "Documentation et commandes curl copiables.",
    terminal: "full",
    navOrder: 5,
    playground: true,
  },
  {
    id: "playground",
    path: "/playground",
    label: "Bac à sable",
    description: "Comparaison côte à côte, focalisée sur le navigateur.",
    terminal: "notice",
    navOrder: 4,
  },
];

/** Routes offered as tabs in the playground comparison. */
export const PLAYGROUND_ROUTES: readonly ContentRoute[] = CONTENT_ROUTES.filter((route) => route.playground);
