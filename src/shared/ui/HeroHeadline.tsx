"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { loadGsap, prefersReducedMotion } from "@/shared/ui/gsap-client";

type HeroHeadlineProps = {
  children: ReactNode;
  className?: string;
};

/**
 * Wraps the hero `<h1>` content and, on mount, splits its rendered text
 * into lines (GSAP SplitText — line breaks depend on the real layout, so
 * this must run client-side after render, not be precomputed) and reveals
 * them with a rise+fade stagger. The full headline is already in the
 * server-rendered HTML; SplitText only restructures it into per-line
 * spans for the animation, then `revert()` on unmount restores the
 * original markup. Skipped entirely under `prefers-reduced-motion`.
 */
export function HeroHeadline({ children, className }: HeroHeadlineProps) {
  const ref = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;

    let cancelled = false;
    let split: InstanceType<typeof import("gsap/SplitText").SplitText> | undefined;
    let tween: gsap.core.Tween | undefined;

    loadGsap().then(({ gsap, SplitText }) => {
      if (cancelled || !ref.current) return;
      split = new SplitText(ref.current, {
        type: "lines",
        mask: "lines",
        linesClass: "hero-headline-line",
      });
      tween = gsap.fromTo(
        split.lines,
        { opacity: 0, yPercent: 100 },
        { opacity: 1, yPercent: 0, duration: 0.7, ease: "power3.out", stagger: 0.12 }
      );
    });

    return () => {
      cancelled = true;
      tween?.kill();
      split?.revert();
    };
  }, []);

  return (
    <h1 ref={ref} className={className}>
      {children}
    </h1>
  );
}
