import type { ReactNode } from "react";
import { ArrowRight, Terminal } from "lucide-react";
import { getHomeContent } from "@/modules/content/content.service";
import { getPublicOrigin } from "@/platform/http/origin";
import { BrandMark } from "@/shared/ui/BrandMark";
import { CodeBlock } from "@/shared/ui/CodeBlock";
import { HeroReveal } from "@/shared/ui/HeroReveal";
import { Section } from "@/shared/ui/Section";
import { SiteFooter } from "@/shared/ui/SiteFooter";
import { SiteHeader } from "@/shared/ui/SiteHeader";

export const dynamic = "force-dynamic";

/** Highlights specific phrases from the real tagline text in orange — the data stays the single source of truth; only presentation changes. */
function highlightTagline(text: string): ReactNode {
  const phrases = ["Deux représentations", "vérité"];
  const pattern = new RegExp(`(${phrases.join("|")})`, "g");
  return text.split(pattern).map((part, i) =>
    phrases.includes(part) ? (
      <span key={i} className="text-accent-vivid">
        {part}
      </span>
    ) : (
      <span key={i}>{part}</span>
    )
  );
}

export default async function HomePage() {
  const [content, origin] = await Promise.all([getHomeContent(), getPublicOrigin()]);

  return (
    <>
      <SiteHeader title={content.title} links={content.navLinks} overHero />

      <main className="flex-1">
        <section className="hero-gradient">
          <HeroReveal className="mx-auto grid max-w-5xl gap-10 px-6 py-16 sm:py-24 lg:grid-cols-[1fr_auto] lg:items-center">
            <div>
              <h1 className="max-w-2xl font-serif text-4xl leading-tight text-hero-foreground sm:text-5xl">
                {highlightTagline(content.tagline)}
              </h1>
              <p className="mt-4 max-w-xl text-lg text-hero-muted">{content.intro}</p>
              <div className="mt-10">
                <a
                  href="/help"
                  className="btn-gradient inline-flex items-center justify-center gap-2 rounded-md px-5 py-3 text-sm font-medium text-accent-foreground shadow-[var(--shadow-card)] transition-opacity hover:opacity-90"
                >
                  Voir depuis un terminal
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </a>
              </div>
            </div>
            <BrandMark className="hidden h-32 w-32 text-accent-vivid lg:block" />
          </HeroReveal>
        </section>

        <div className="border-b border-border bg-surface-alt">
          <HeroReveal
            as="dl"
            className="mx-auto grid max-w-5xl gap-6 px-6 py-8 sm:grid-cols-3"
            delay={0.2}
          >
            {content.stats.map((stat) => (
              <div key={stat.id}>
                <dd className="font-serif text-3xl text-foreground">
                  {stat.value}
                  {stat.unit ? <span className="ml-1 text-base text-muted">{stat.unit}</span> : null}
                </dd>
                <dt className="mt-1 text-sm text-muted">{stat.label}</dt>
              </div>
            ))}
          </HeroReveal>
        </div>

        <div className="mx-auto max-w-5xl px-6">
          <Section title="Ressources">
            <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {content.resources.map((resource) => (
                <li
                  key={resource.id}
                  className="rounded-lg border-t-4 border-accent-vivid bg-surface p-5 shadow-[var(--shadow-card)] ring-1 ring-border"
                >
                  <p className="text-xs uppercase tracking-wide text-accent">{resource.category}</p>
                  <h3 className="mt-2 font-serif text-lg text-foreground">{resource.title}</h3>
                  <p className="mt-2 text-sm text-muted">{resource.summary}</p>
                </li>
              ))}
            </ul>
          </Section>

          <Section
            title="Essayer l'autre représentation"
            description="La même URL, exactement, lue dans un terminal plutôt que dans un navigateur."
            className="pb-20"
          >
            <CodeBlock command={`curl.exe -sS --max-time 10 ${origin}/`} />
          </Section>
        </div>
      </main>

      <SiteFooter>
        <Terminal className="h-4 w-4" aria-hidden />
        curl-moi ça — une application, deux représentations, une seule source de vérité.
      </SiteFooter>
    </>
  );
}
