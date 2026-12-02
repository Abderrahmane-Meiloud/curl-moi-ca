import { getDashboardContent } from "@/modules/content/content.service";
import { SITE_NAME } from "@/config/site";
import { Section } from "@/shared/ui/Section";
import { SiteFooter } from "@/shared/ui/SiteFooter";
import { SiteHeader } from "@/shared/ui/SiteHeader";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const content = await getDashboardContent();
  const maxCount = Math.max(...content.categoryBreakdown.map((c) => c.count), 1);

  return (
    <>
      <SiteHeader title={SITE_NAME} links={content.navLinks} />

      <main className="flex-1">
        <div className="mx-auto max-w-5xl px-6 py-16">
          <h1 className="font-serif text-3xl text-foreground sm:text-4xl">{content.title}</h1>
          <p className="mt-4 max-w-2xl text-muted">{content.intro}</p>

          <Section title="Chiffres clés">
            <dl className="grid gap-4 sm:grid-cols-3">
              {content.stats.map((stat) => (
                <div
                  key={stat.id}
                  className="rounded-lg border-t-4 border-accent-vivid bg-surface p-5 shadow-[var(--shadow-card)] ring-1 ring-border"
                >
                  <dt className="text-sm text-muted">{stat.label}</dt>
                  <dd className="mt-2 font-serif text-3xl text-foreground">
                    {stat.value}
                    {stat.unit ? (
                      <span className="ml-1 text-base text-muted">{stat.unit}</span>
                    ) : null}
                  </dd>
                  {stat.note ? <p className="mt-1 text-xs text-muted">{stat.note}</p> : null}
                </div>
              ))}
            </dl>
          </Section>

          <Section
            title="Ressources par catégorie"
            description="Calculé à partir des ressources réellement listées sur /explore."
          >
            <ul className="flex flex-col gap-3">
              {content.categoryBreakdown.map((entry) => (
                <li key={entry.category} className="flex items-center gap-4">
                  <span className="w-36 shrink-0 text-sm text-muted">{entry.category}</span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-border">
                    <div
                      className="h-2 rounded-full bg-accent-vivid"
                      style={{ width: `${(entry.count / maxCount) * 100}%` }}
                    />
                  </div>
                  <span className="w-6 shrink-0 text-right text-sm text-foreground">{entry.count}</span>
                </li>
              ))}
            </ul>
          </Section>

          <Section
            title="Routes de l'application"
            description="État réel des routes publiques exposées par ce serveur, pas une maquette."
            className="pb-20"
          >
            <div className="overflow-x-auto rounded-lg border border-border bg-surface shadow-[var(--shadow-card)]">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border text-xs uppercase tracking-wide text-muted">
                  <tr>
                    <th className="px-4 py-3 font-medium">Route</th>
                    <th className="px-4 py-3 font-medium">Terminal</th>
                    <th className="px-4 py-3 font-medium">Description</th>
                  </tr>
                </thead>
                <tbody>
                  {content.routes.map((route) => (
                    <tr key={route.path} className="border-b border-border last:border-0">
                      <td className="px-4 py-3 font-mono text-xs text-foreground">{route.path}</td>
                      <td className="px-4 py-3">
                        <span className={route.hasTerminal ? "text-accent" : "text-muted"}>
                          {route.hasTerminal ? "Oui" : "Web uniquement"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-muted">{route.description}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Section>
        </div>
      </main>

      <SiteFooter>curl-moi ça</SiteFooter>
    </>
  );
}
