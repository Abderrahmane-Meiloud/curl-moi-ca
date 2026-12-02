import Link from "next/link";
import { SITE_NAME } from "@/config/site";
import { getNavLinks } from "@/modules/content/content.service";
import { PLAYGROUND_ROUTES } from "@/modules/content/routes";
import { resolveContentTerminalText } from "@/modules/content/terminal/registry";
import { getPublicOrigin } from "@/platform/http/origin";
import { SiteFooter } from "@/shared/ui/SiteFooter";
import { SiteHeader } from "@/shared/ui/SiteHeader";
import { cn } from "@/shared/ui/cn";

export const dynamic = "force-dynamic";

export default async function PlaygroundPage({
  searchParams,
}: {
  searchParams: Promise<{ route?: string }>;
}) {
  const sp = await searchParams;
  const selected = PLAYGROUND_ROUTES.find((r) => r.id === sp.route) ?? PLAYGROUND_ROUTES[0];
  const origin = await getPublicOrigin();
  // Same resolver the real curl response uses. colors: false — this pane is an
  // HTML <pre>, which can't interpret ANSI escape codes; curl still gets color.
  const terminalText =
    (await resolveContentTerminalText(selected.path.slice(1), new URLSearchParams(), { origin, colors: false })) ?? "";
  const navLinks = getNavLinks();

  return (
    <>
      <SiteHeader title={SITE_NAME} links={navLinks} />

      <main className="flex-1">
        <div className="mx-auto max-w-6xl px-6 py-16">
          <h1 className="font-serif text-3xl text-foreground sm:text-4xl">curl-moi ça — Bac à sable</h1>
          <p className="mt-4 max-w-2xl text-muted">
            Comparez, côte à côte, le rendu navigateur (HTML réel, dans un cadre intégré) et le rendu
            terminal réel de la même page, générés à partir des mêmes données.
          </p>

          <div className="mt-8 flex flex-wrap gap-2" role="tablist" aria-label="Route à comparer">
            {PLAYGROUND_ROUTES.map((route) => (
              <Link
                key={route.id}
                href={`/playground?route=${route.id}`}
                role="tab"
                aria-selected={route.id === selected.id}
                className={cn(
                  "rounded-md border px-4 py-2 text-sm font-medium",
                  route.id === selected.id
                    ? "border-accent bg-accent-vivid/10 text-accent"
                    : "border-border text-muted hover:border-accent hover:text-foreground"
                )}
              >
                {route.label}
              </Link>
            ))}
          </div>

          <div className="mt-6 grid gap-6 pb-20 lg:grid-cols-2">
            <div className="overflow-hidden rounded-lg border border-border bg-surface shadow-[var(--shadow-card)]">
              <p className="border-b border-border px-4 py-2 text-xs uppercase tracking-wide text-muted">
                Navigateur — {selected.path}
              </p>
              <iframe
                title={`Aperçu navigateur de ${selected.path}`}
                src={selected.path}
                className="h-[32rem] w-full bg-background"
              />
            </div>

            <div className="overflow-hidden rounded-lg border border-border bg-surface shadow-[var(--shadow-card)]">
              <p className="border-b border-border px-4 py-2 text-xs uppercase tracking-wide text-muted">
                Terminal — curl {selected.path}
              </p>
              <pre className="h-[32rem] overflow-auto p-4 font-mono text-xs leading-relaxed text-foreground">
                {terminalText}
              </pre>
            </div>
          </div>
        </div>
      </main>

      <SiteFooter>curl-moi ça — bac à sable focalisé sur le navigateur.</SiteFooter>
    </>
  );
}
