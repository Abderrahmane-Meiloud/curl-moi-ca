import type { ResourceItem, NavLink, RouteInfo } from "./content.models";
import { SITE_NAME } from "@/config/site";
import { CONTENT_ROUTES } from "./routes";

/**
 * Single source of truth for curl-moi ça's content data. Both the HTML
 * renderer and the terminal text renderer read from these same constants
 * (via `content.service.ts`) so the two representations never drift.
 *
 * UI copy is French; the brand name and literal `curl` shell
 * commands are intentionally left untranslated. Key figures shown to users
 * (route/resource counts) are computed in `content.service.ts` from this
 * data and from `platform/terminal/text.ts`'s `DEFAULT_WIDTH` — never
 * hardcoded — so they stay accurate as routes/resources change.
 */

export const SITE_TITLE = SITE_NAME;

export const SITE_TAGLINE = "Une application. Deux représentations. Une seule source de vérité.";

export const RESOURCES: ResourceItem[] = [
  {
    id: "negotiation",
    title: "Négociation de contenu HTTP",
    summary: "La même route examine Accept et User-Agent pour répondre en HTML ou en texte brut.",
    category: "Architecture",
  },
  {
    id: "terminal-engine",
    title: "Moteur de rendu terminal",
    summary:
      "Des fonctions de formatage pures transforment des modèles de vue partagés en texte UTF-8 lisible et borné en largeur.",
    category: "Architecture",
  },
  {
    id: "repository",
    title: "Interface de dépôt",
    summary:
      "Le contenu est lu via une interface de dépôt, adossée aujourd'hui à des données en mémoire, afin de pouvoir changer de stockage plus tard sans toucher aux rendus.",
    category: "Fondations",
  },
  {
    id: "design-tokens",
    title: "Jetons de design",
    summary:
      "Couleurs, typographies et espacements sont définis comme des variables CSS partagées par tous les composants.",
    category: "Design",
  },
  {
    id: "test-suite",
    title: "Suite de vérification",
    summary:
      "Des tests unitaires, une vérification HTTP réelle et des tests de bout en bout couvrent la négociation, le rendu et la navigation.",
    category: "Vérification",
  },
  {
    id: "architecture-checker",
    title: "Vérificateur d'architecture",
    summary:
      "Une analyse statique des imports détecte les cycles et les dépendances interdites entre les modules du projet.",
    category: "Vérification",
  },
  {
    id: "playground",
    title: "Terrain d'essai",
    summary:
      "Comparez côte à côte le rendu navigateur et le rendu terminal d'une même page, générés à partir des mêmes données.",
    category: "Expérience",
  },
  {
    id: "dashboard",
    title: "Tableau de bord",
    summary: "Un résumé agrégé des ressources et des routes disponibles.",
    category: "Expérience",
  },
];

/** Derived from the route catalog (`routes.ts`); order follows `navOrder`. */
export const HOME_NAV_LINKS: NavLink[] = CONTENT_ROUTES.filter((route) => route.navOrder !== undefined)
  .sort((a, b) => (a.navOrder ?? 0) - (b.navOrder ?? 0))
  .map((route) => ({ label: route.label, href: route.path }));

/**
 * Templates, not full commands: `content.service.ts` builds the actual
 * `curl` command using the request's real public origin (not a
 * hardcoded `localhost:3000`), so the same command is correct whether
 * running locally or deployed.
 */
export interface CurlExampleTemplate {
  label: string;
  flags: string[];
  path: string;
}

export const CURL_EXAMPLE_TEMPLATES: CurlExampleTemplate[] = [
  { label: "Récupérer la page d'accueil en texte brut", flags: ["-sS", "--max-time", "10"], path: "/" },
  {
    label: "Récupérer la page d'aide et afficher les en-têtes de réponse",
    flags: ["-sS", "-D", "-", "--max-time", "10"],
    path: "/help",
  },
  {
    label: "Forcer explicitement la représentation navigateur (HTML)",
    flags: ["-sS", "-H", '"Accept: text/html"', "--max-time", "10"],
    path: "/",
  },
  {
    label: "Requête HEAD (en-têtes seulement, pas de corps)",
    flags: ["-sS", "-I", "--max-time", "10"],
    path: "/",
  },
  {
    label: "Récupérer le tableau de bord en texte brut",
    flags: ["-sS", "--max-time", "10"],
    path: "/dashboard",
  },
  {
    label: "Sortie sans couleurs ANSI (fichier, redirection, capture)",
    flags: ["-sS", "--max-time", "10"],
    path: "/?color=never",
  },
  {
    label: "Explorer les ressources, filtrées par catégorie",
    flags: ["-sS", "--max-time", "10"],
    path: "/explore?category=Design",
  },
];

export const HELP_NOTES: string[] = [
  "La page navigateur et cette sortie terminal proviennent des mêmes données partagées et de la même URL publique.",
  "Il n'existe pas de domaine terminal séparé ni de redirection : la négociation de contenu se fait sur la même route.",
  "Les chemins inconnus renvoient une vraie erreur 404 (en texte brut pour curl), jamais une fausse page de succès.",
  "La sortie terminal est colorée (ANSI) par défaut. Le serveur ne peut pas savoir si la sortie est redirigée : ajoutez ?color=never à l'URL pour obtenir du texte sans séquences d'échappement.",
  "Sous Windows PowerShell 5.1, curl est un alias de Invoke-WebRequest : utilisez curl.exe à la place de curl.",
  "Le bac à sable (/playground) reste focalisé sur le navigateur ; il n'a pas de représentation terminal dédiée.",
];

/**
 * Describes curl-moi ça's own actual public routes — used on the dashboard and
 * in the terminal's key-figures summary. Derived from the route catalog
 * (`routes.ts`), which is the single source of truth for which routes exist.
 */
export const ROUTE_OVERVIEW: RouteInfo[] = CONTENT_ROUTES.map((route) => ({
  path: route.path,
  label: route.label,
  hasTerminal: route.terminal === "full",
  description: route.description,
}));
