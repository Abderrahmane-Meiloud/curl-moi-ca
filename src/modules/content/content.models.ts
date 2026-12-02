import { z } from "zod";

/**
 * Shared view-model types consumed by both the HTML renderer (React pages)
 * and the terminal text renderer. Keeping one set of types for both
 * guarantees the two representations stay structurally identical.
 *
 * The raw data primitives (`DemoStat`, `DemoResource`, `CurlExample`,
 * `NavLink`, `RouteInfo`) are defined as zod schemas rather than plain
 * interfaces. The repository validates fixture data against these schemas
 * at startup (see `content.repository.in-memory.ts`), so malformed demo
 * data fails fast with a clear error instead of silently reaching a
 * renderer.
 * This also anticipates a future repository implementation backed by a
 * real store, where runtime shape-checking of persisted/untrusted data is
 * actually load-bearing, not just a formality.
 */

export const DemoStatSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  value: z.string().min(1),
  unit: z.string().min(1).optional(),
  note: z.string().min(1).optional(),
});
export type DemoStat = z.infer<typeof DemoStatSchema>;

export const DemoResourceSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  summary: z.string().min(1),
  category: z.string().min(1),
});
export type DemoResource = z.infer<typeof DemoResourceSchema>;

export const CurlExampleSchema = z.object({
  label: z.string().min(1),
  command: z.string().min(1),
});
export type CurlExample = z.infer<typeof CurlExampleSchema>;

export const NavLinkSchema = z.object({
  label: z.string().min(1),
  href: z.string().min(1),
});
export type NavLink = z.infer<typeof NavLinkSchema>;

export interface HomeContent {
  title: string;
  tagline: string;
  intro: string;
  stats: DemoStat[];
  resources: DemoResource[];
  navLinks: NavLink[];
}

export interface HelpContent {
  title: string;
  intro: string;
  curlExamples: CurlExample[];
  navLinks: NavLink[];
  notes: string[];
}

export const RouteInfoSchema = z.object({
  path: z.string().min(1),
  label: z.string().min(1),
  hasTerminal: z.boolean(),
  description: z.string().min(1),
});
export type RouteInfo = z.infer<typeof RouteInfoSchema>;

export interface CategoryCount {
  category: string;
  count: number;
}

export interface DashboardContent {
  title: string;
  intro: string;
  stats: DemoStat[];
  categoryBreakdown: CategoryCount[];
  routes: RouteInfo[];
  navLinks: NavLink[];
}

export interface ExploreContent {
  title: string;
  intro: string;
  resources: DemoResource[];
  categories: string[];
  query: string;
  selectedCategory: string | null;
  totalCount: number;
  navLinks: NavLink[];
}

export interface ExploreDetailContent {
  title: string;
  resource: DemoResource;
  navLinks: NavLink[];
}

/**
 * NOT built by `content.service.ts`: the application layer must not depend
 * on terminal presentation (see docs/DECISIONS.md). The playground page
 * assembles its own terminal text by calling the real renderers directly
 * via `modules/content/terminal/playground-routes.ts`, a presentation-
 * layer file that is allowed to depend on both application and presentation.
 * `PlaygroundRoute` is just the plain data shape for one selectable route.
 */
export interface PlaygroundRoute {
  key: string;
  label: string;
  path: string;
}
