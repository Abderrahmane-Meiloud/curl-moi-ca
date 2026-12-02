import { getHelpContent } from "@/modules/content/content.service";
import { SITE_NAME } from "@/config/site";
import { getPublicOrigin } from "@/platform/http/origin";
import { CodeBlock } from "@/shared/ui/CodeBlock";
import { Section } from "@/shared/ui/Section";
import { SiteFooter } from "@/shared/ui/SiteFooter";
import { SiteHeader } from "@/shared/ui/SiteHeader";

export const dynamic = "force-dynamic";

export default async function HelpPage() {
  const origin = await getPublicOrigin();
  const content = await getHelpContent(origin);

  return (
    <>
      <SiteHeader title={SITE_NAME} links={content.navLinks} />

      <main className="mx-auto max-w-3xl flex-1 px-6 py-16">
        <h1 className="font-serif text-3xl text-foreground sm:text-4xl">{content.title}</h1>
        <p className="mt-4 text-muted">{content.intro}</p>

        <Section title="Essayez par vous-même">
          <div className="flex flex-col gap-4">
            {content.curlExamples.map((example) => (
              <CodeBlock key={example.command} label={example.label} command={example.command} />
            ))}
          </div>
        </Section>

        <Section title="Remarques" className="pb-10">
          <ul className="space-y-2 text-sm text-muted">
            {content.notes.map((note) => (
              <li key={note} className="flex gap-2">
                <span aria-hidden className="text-accent">
                  —
                </span>
                <span>{note}</span>
              </li>
            ))}
          </ul>
        </Section>
      </main>

      <SiteFooter>curl-moi ça</SiteFooter>
    </>
  );
}
