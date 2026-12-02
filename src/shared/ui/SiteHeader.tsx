"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { cn } from "@/shared/ui/cn";
import { BrandMark } from "@/shared/ui/BrandMark";

export interface SiteNavLink {
  label: string;
  href: string;
}

/**
 * Shared chrome, not feature-specific: it takes nav links as plain
 * `{label, href}` data (not the content module's `NavLink` type) so this
 * component has no import from `modules/content` — any caller can hand it
 * a compatible array.
 *
 * `overHero`: when true (the home page only), the header starts styled
 * for the dark hero behind it (transparent, light text) and switches to
 * the normal light sticky style once the page scrolls past the hero. On
 * every other page there is no dark hero behind the header, so it stays
 * in the light style throughout.
 */
export function SiteHeader({
  title,
  links,
  overHero = false,
}: {
  title: string;
  links: SiteNavLink[];
  overHero?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(!overHero);

  useEffect(() => {
    if (!overHero) return;
    function onScroll() {
      setScrolled(window.scrollY > 64);
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [overHero]);

  const light = !overHero || scrolled;

  return (
    <>
      {/* When overHero, the header is fixed and overlaps the hero transparently
          (no spacer); otherwise it still needs this spacer so fixed
          positioning doesn't hide the page's own content underneath it. */}
      {!overHero && <div className="h-[64px]" aria-hidden />}
      <header
        className={cn(
          "fixed inset-x-0 top-0 z-50 transition-colors duration-200",
          light ? "border-b border-border bg-surface/95 backdrop-blur-sm" : "border-b border-transparent bg-transparent"
        )}
      >
      <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
        <Link
          href="/"
          className={cn("flex items-center gap-2 font-serif text-xl", light ? "text-foreground" : "text-hero-foreground")}
        >
          <BrandMark className="h-8 w-8" />
          {title}
        </Link>

        <nav className="hidden gap-6 text-sm sm:flex" aria-label="Principal">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                "nav-link",
                light
                  ? "text-muted hover:text-foreground"
                  : "text-hero-muted hover:text-hero-foreground"
              )}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <button
          type="button"
          className={cn(
            "inline-flex items-center justify-center rounded-md border p-2 sm:hidden",
            light ? "border-border text-foreground" : "border-hero-foreground/30 text-hero-foreground"
          )}
          aria-label={open ? "Fermer le menu" : "Ouvrir le menu"}
          aria-expanded={open}
          aria-controls="mobile-nav"
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X className="h-5 w-5" aria-hidden /> : <Menu className="h-5 w-5" aria-hidden />}
        </button>
      </div>

      <nav
        id="mobile-nav"
        aria-label="Principal (mobile)"
        className={cn("border-t border-border bg-surface sm:hidden", open ? "block" : "hidden")}
      >
        <div className="mx-auto flex max-w-5xl flex-col gap-1 px-6 py-3">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="rounded-md px-2 py-2 text-sm text-muted hover:bg-surface-alt hover:text-foreground"
              onClick={() => setOpen(false)}
            >
              {link.label}
            </Link>
          ))}
        </div>
      </nav>
    </header>
    </>
  );
}
