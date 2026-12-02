"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { loadGsap, prefersReducedMotion } from "@/shared/ui/gsap-client";

type HeroLogoProps = {
  children: ReactNode;
  className?: string;
};

/**
 * Wraps the hero's brand logo: fades/scales it in on mount, then settles
 * into a slow, subtle, continuous vertical float (a few px, several
 * seconds per cycle — decorative only, never blocks or shifts layout
 * since it's a `transform`, not top/height). Skipped entirely under
 * `prefers-reduced-motion`, leaving the logo static.
 */
export function HeroLogo({ children, className }: HeroLogoProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;

    let cancelled = false;
    let entrance: gsap.core.Tween | undefined;
    let float: gsap.core.Tween | undefined;

    loadGsap().then(({ gsap }) => {
      if (cancelled || !ref.current) return;
      entrance = gsap.fromTo(
        ref.current,
        { opacity: 0, scale: 0.85 },
        {
          opacity: 1,
          scale: 1,
          duration: 0.8,
          ease: "power2.out",
          delay: 0.3,
          onComplete: () => {
            if (cancelled || !ref.current) return;
            float = gsap.to(ref.current, {
              y: -10,
              duration: 2.6,
              ease: "sine.inOut",
              repeat: -1,
              yoyo: true,
            });
          },
        }
      );
    });

    return () => {
      cancelled = true;
      entrance?.kill();
      float?.kill();
    };
  }, []);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
