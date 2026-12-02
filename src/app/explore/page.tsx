import Link from "next/link";
import { SITE_NAME } from "@/config/site";
import { getExploreContent } from "@/modules/content/content.service";
import { SiteFooter } from "@/shared/ui/SiteFooter";
import { SiteHeader } from "@/shared/ui/SiteHeader";
import { cn } from "@/shared/ui/cn";

export const dynamic = "force-dynamic";

function buildHref(params: { q?: string; category?: string }): string {
  const search = new URLSearchParams();
  if (params.q) search.set("q", params.q);
  if (params.category) search.set("category", params.category);
  const qs = search.toString();
  return qs ? `/explore?${qs}` : "/explore";
}

export default async function ExplorePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string }>;
}) {
  const sp = await searchParams;
  const content = await getExploreContent({ query: sp.q ?? "", category: sp.category });

  return (
    <>
      <SiteHeader title={SITE_NAME} links={content.navLinks} />

      <main className="flex-1">
        <div className="mx-auto max-w-5xl px-6 py-16">
          <h1 className="font-serif text-3xl text-foreground sm:text-4xl">{content.title}</h1>
          <p className="mt-4 max-w-2xl text-muted">{content.intro}</p>

          <form method="get" action="/explore" className="mt-8 flex flex-col gap-3 sm:flex-row">
            <label htmlFor="explore-search" className="sr-only">
              Rechercher une ressource
            </label>
            <input
              id="explore-search"
              type="search"
              name="q"
              defaultValue={content.query}
              placeholder="Rechercher par titre ou résumé…"
              className="w-full rounded-md border border-border bg-surface px-4 py-2.5 text-sm text-foreground placeholder:text-muted focus-visible:outline-2 focus-visible:outline-accent sm:max-w-sm"
            />
            {content.selectedCategory ? (
              <input type="hidden" name="category" value={content.selectedCategory} />
            ) : null}
            <button
              type="submit"
              className="inline-flex items-center justify-center rounded-md border border-border bg-surface px-4 py-2.5 text-sm font-medium text-foreground hover:border-accent"
            >
              Rechercher
            </button>
          </form>

          <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Filtrer par catégorie">
            <Link
              href={buildHref({ q: content.query })}
              className={cn(
                "rounded-full border px-3 py-1.5 text-xs font-medium uppercase tracking-wide",
                content.selectedCategory
                  ? "border-border text-muted hover:border-accent hover:text-foreground"
                  : "border-accent bg-accent-vivid/10 text-accent"
              )}
              aria-current={content.selectedCategory ? undefined : "true"}
            >
              Toutes
            </Link>
            {content.categories.map((category) => (
              <Link
                key={category}
                href={buildHref({ q: content.query, category })}
                className={cn(
                  "rounded-full border px-3 py-1.5 text-xs font-medium uppercase tracking-wide",
                  content.selectedCategory === category
                    ? "border-accent bg-accent-vivid/10 text-accent"
                    : "border-border text-muted hover:border-accent hover:text-foreground"
                )}
                aria-current={content.selectedCategory === category ? "true" : undefined}
              >
                {category}
              </Link>
            ))}
          </div>

          <p className="mt-6 text-sm text-muted">
            {content.resources.length} / {content.totalCount} ressource(s) affichée(s).{" "}
            {content.query || content.selectedCategory ? (
              <Link href="/explore" className="text-accent hover:underline">
                Réinitialiser
              </Link>
            ) : null}
          </p>

          {content.resources.length > 0 ? (
            <ul className="mt-6 grid gap-5 pb-20 sm:grid-cols-2 lg:grid-cols-3">
              {content.resources.map((resource) => (
                <li key={resource.id}>
                  <Link
                    href={`/explore/${resource.id}`}
                    className="block h-full rounded-lg border-t-4 border-accent-vivid bg-surface p-5 shadow-[var(--shadow-card)] ring-1 ring-border transition-colors hover:ring-accent"
                  >
                    <p className="text-xs uppercase tracking-wide text-accent">{resource.category}</p>
                    <h3 className="mt-2 font-serif text-lg text-foreground">{resource.title}</h3>
                    <p className="mt-2 text-sm text-muted">{resource.summary}</p>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-6 rounded-md border border-border bg-surface px-4 py-6 text-center text-sm text-muted">
              Aucune ressource ne correspond à cette recherche ou à ce filtre.
            </p>
          )}
        </div>
      </main>

      <SiteFooter>curl-moi ça</SiteFooter>
    </>
  );
}
