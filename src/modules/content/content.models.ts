import { z } from "zod";

/**
 * View-model and data types shared by the HTML pages and the terminal
 * renderers, so both representations stay structurally identical.
 *
 * Zod schemas exist only for data that is parsed at runtime — the fixture
 * resources (`content.repository.in-memory.ts`) and navigation links
 * (`content.service.ts`) — so malformed data fails fast at startup. Every
 * other type here is a plain interface.
 */

export interface StatItem {
  id: string;
  label: string;
  value: string;
  unit?: string;
  note?: string;
}

export const ResourceItemSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  summary: z.string().min(1),
  category: z.string().min(1),
});
export type ResourceItem = z.infer<typeof ResourceItemSchema>;

export interface CurlExample {
  label: string;
  command: string;
}

export const NavLinkSchema = z.object({
  label: z.string().min(1),
  href: z.string().min(1),
});
export type NavLink = z.infer<typeof NavLinkSchema>;

export interface HomeContent {
  title: string;
  tagline: string;
  intro: string;
  stats: StatItem[];
  resources: ResourceItem[];
  navLinks: NavLink[];
}

export interface HelpContent {
  title: string;
  intro: string;
  curlExamples: CurlExample[];
  navLinks: NavLink[];
  notes: string[];
}

export interface RouteInfo {
  path: string;
  label: string;
  hasTerminal: boolean;
  description: string;
}

export interface CategoryCount {
  category: string;
  count: number;
}

export interface DashboardContent {
  title: string;
  intro: string;
  stats: StatItem[];
  categoryBreakdown: CategoryCount[];
  routes: RouteInfo[];
  navLinks: NavLink[];
}

export interface ExploreContent {
  title: string;
  intro: string;
  resources: ResourceItem[];
  categories: string[];
  query: string;
  selectedCategory: string | null;
  totalCount: number;
  navLinks: NavLink[];
}

export interface ExploreDetailContent {
  title: string;
  resource: ResourceItem;
  navLinks: NavLink[];
}
