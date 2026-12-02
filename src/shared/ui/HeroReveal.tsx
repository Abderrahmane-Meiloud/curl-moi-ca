"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { loadGsap, prefersReducedMotion as getPrefersReducedMotion } from "@/shared/ui/gsap-client";

type HeroRevealProps = {
  children: ReactNode;
  className?: string;
  /** Seconds to wait before this group starts, so multiple groups can sequence (e.g. hero, then stats). */
  delay?: number;
  /** The wrapping element tag. Defaults to "div"; use "dl" to keep a stat-row's dt/dd semantics valid. */
  as?: "div" | "dl";
};

/**
 * Fades/rises its direct children in on mount with GSAP, staggered.
 * Skips the animation entirely under `prefers-reduced-motion: reduce`,
 * consistent with the CSS reduced-motion rule in `globals.css` — content
 * is already visible from server-rendered HTML either way, this only
 * animates the *entrance*.
 */
export function HeroReveal({ children, className, delay = 0, as: Tag = "div" }: HeroRevealProps) {
  const containerRef = useRef<HTMLDivElement & HTMLDListElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const targets = Array.from(container.children);
    if (getPrefersReducedMotion() || targets.length === 0) return;

    let cancelled = false;
    let tween: gsap.core.Tween | undefined;
    loadGsap().then(({ gsap }) => {
      if (cancelled) return;
      tween = gsap.fromTo(
        targets,
        { opacity: 0, y: 16 },
        { opacity: 1, y: 0, duration: 0.6, ease: "power2.out", stagger: 0.12, delay }
      );
    });

    return () => {
      cancelled = true;
      tween?.kill();
    };
  }, [delay]);

  return (
    <Tag ref={containerRef} className={className}>
      {children}
    </Tag>
  );
}
