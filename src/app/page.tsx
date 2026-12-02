import type { ReactNode } from "react";
import { ArrowRight, Terminal } from "lucide-react";
import { getHomeContent } from "@/modules/content/content.service";
import { buildCurlCommand } from "@/modules/content/curl-command";
import { getPublicOrigin } from "@/platform/http/origin";
import { BrandMark } from "@/shared/ui/BrandMark";
import { CodeBlock } from "@/shared/ui/CodeBlock";
import { HeroHeadline } from "@/shared/ui/HeroHeadline";
import { HeroLogo } from "@/shared/ui/HeroLogo";
import { HeroReveal } from "@/shared/ui/HeroReveal";
import { HeroSpotlight } from "@/shared/ui/HeroSpotlight";
import { MagneticButton } from "@/shared/ui/MagneticButton";
import { ScrollReveal } from "@/shared/ui/ScrollReveal";
import { Section } from "@/shared/ui/Section";
import { SiteFooter } from "@/shared/ui/SiteFooter";
import { SiteHeader } from "@/shared/ui/SiteHeader";
import { StatCounter } from "@/shared/ui/StatCounter";
import { TiltCard } from "@/shared/ui/TiltCard";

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
        <HeroSpotlight as="section" className="hero-gradient hero-gradient-animated relative overflow-hidden">
          <div className="relative z-10 mx-auto grid max-w-5xl gap-10 px-6 py-16 sm:py-24 lg:grid-cols-[1fr_auto] lg:items-center">
            <div>
              <HeroHeadline className="max-w-2xl font-serif text-4xl leading-tight text-hero-foreground sm:text-5xl">
                {highlightTagline(content.tagline)}
              </HeroHeadline>
              <HeroReveal delay={0.5}>
                <p className="mt-4 max-w-xl text-lg text-hero-muted">{content.intro}</p>
                <div className="mt-10">
                  <MagneticButton>
                    <a
                      href="/help"
                      className="btn-gradient inline-flex items-center justify-center gap-2 rounded-md px-5 py-3 text-sm font-medium text-accent-foreground shadow-[var(--shadow-card)] transition-opacity hover:opacity-90"
                    >
                      Voir depuis un terminal
                      <ArrowRight className="h-4 w-4" aria-hidden />
                    </a>
                  </MagneticButton>
                </div>
              </HeroReveal>
            </div>
            <HeroLogo className="hidden lg:block">
              <BrandMark className="h-32 w-32 text-accent-vivid" />
            </HeroLogo>
          </div>
        </HeroSpotlight>

        <div className="border-b border-border bg-surface-alt">
          <HeroReveal
            as="dl"
            className="mx-auto grid max-w-5xl gap-6 px-6 py-8 sm:grid-cols-3"
            delay={0.2}
          >
            {content.stats.map((stat) => (
              <div key={stat.id}>
                <dd className="font-serif text-3xl text-foreground">
                  <StatCounter value={stat.value} />
                  {stat.unit ? <span className="ml-1 text-base text-muted">{stat.unit}</span> : null}
                </dd>
                <dt className="mt-1 text-sm text-muted">{stat.label}</dt>
              </div>
            ))}
          </HeroReveal>
        </div>

        <div className="mx-auto max-w-5xl px-6">
          <Section title="Ressources">
            <ScrollReveal as="ul" className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {content.resources.map((resource) => (
                <TiltCard
                  key={resource.id}
                  as="li"
                  className="rounded-lg border-t-4 border-accent-vivid bg-surface p-5 shadow-[var(--shadow-card)] ring-1 ring-border"
                >
                  <p className="text-xs uppercase tracking-wide text-accent">{resource.category}</p>
                  <h3 className="mt-2 font-serif text-lg text-foreground">{resource.title}</h3>
                  <p className="mt-2 text-sm text-muted">{resource.summary}</p>
                </TiltCard>
              ))}
            </ScrollReveal>
          </Section>

          <Section
            title="Essayer l'autre représentation"
            description="La même URL, exactement, lue dans un terminal plutôt que dans un navigateur."
            className="pb-20"
          >
            <CodeBlock command={buildCurlCommand(origin, ["-sS", "--max-time", "10"], "/")} />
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
