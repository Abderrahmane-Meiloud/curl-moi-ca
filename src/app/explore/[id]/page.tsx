import Link from "next/link";
import { SITE_NAME } from "@/config/site";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getExploreDetailContent } from "@/modules/content/content.service";
import { SiteFooter } from "@/shared/ui/SiteFooter";
import { SiteHeader } from "@/shared/ui/SiteHeader";

export const dynamic = "force-dynamic";

export default async function ExploreDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const content = await getExploreDetailContent(id);
  if (!content) {
    notFound();
  }

  return (
    <>
      <SiteHeader title={SITE_NAME} links={content.navLinks} />

      <main className="mx-auto max-w-3xl flex-1 px-6 py-16">
        <Link
          href="/explore"
          className="flex w-fit items-center gap-1.5 text-sm text-muted hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden />
          Retour à Explorer
        </Link>

        <p className="mt-6 text-xs uppercase tracking-wide text-accent">{content.resource.category}</p>
        <h1 className="mt-2 font-serif text-3xl text-foreground sm:text-4xl">{content.resource.title}</h1>
        <p className="mt-4 text-lg text-muted">{content.resource.summary}</p>
      </main>

      <SiteFooter>curl-moi ça</SiteFooter>
    </>
  );
}
