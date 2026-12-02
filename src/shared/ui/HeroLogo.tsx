"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { loadGsap, hasFinePointer, prefersReducedMotion } from "@/shared/ui/gsap-client";

type HeroLogoProps = {
  children: ReactNode;
  className?: string;
};

/**
 * Two nested layers around the hero's brand logo, so the two motions
 * never fight over the same transform:
 *  - outer (`parallaxRef`): mouse-driven parallax — shifts a few px toward
 *    the cursor, tracked across the whole hero section (not just while
 *    hovering the logo itself), via GSAP `quickTo` on `x`/`y`. Disabled on
 *    touch devices and under `prefers-reduced-motion`.
 *  - inner (`floatRef`): fades/scales in on mount, then settles into a
 *    slow continuous vertical float. Disabled under
 *    `prefers-reduced-motion` only (this part has nothing to do with
 *    pointer input, so it still runs on touch devices).
 */
export function HeroLogo({ children, className }: HeroLogoProps) {
  const parallaxRef = useRef<HTMLDivElement>(null);
  const floatRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = floatRef.current;
    if (!el || prefersReducedMotion()) return;

    let cancelled = false;
    let entrance: gsap.core.Tween | undefined;
    let float: gsap.core.Tween | undefined;

    loadGsap().then(({ gsap }) => {
      if (cancelled || !floatRef.current) return;
      entrance = gsap.fromTo(
        floatRef.current,
        { opacity: 0, scale: 0.85 },
        {
          opacity: 1,
          scale: 1,
          duration: 0.8,
          ease: "power2.out",
          delay: 0.3,
          onComplete: () => {
            if (cancelled || !floatRef.current) return;
            float = gsap.to(floatRef.current, {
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

  useEffect(() => {
    const el = parallaxRef.current;
    const hero = el?.closest(".hero-gradient");
    if (!el || !hero || prefersReducedMotion() || !hasFinePointer()) return;

    let cancelled = false;
    let setX: ((value: number) => void) | undefined;
    let setY: ((value: number) => void) | undefined;
    const strength = 14;

    function handleMove(event: Event) {
      if (!hero || !setX || !setY) return;
      const { clientX, clientY } = event as MouseEvent;
      const rect = hero.getBoundingClientRect();
      const nx = (clientX - rect.left) / rect.width - 0.5;
      const ny = (clientY - rect.top) / rect.height - 0.5;
      setX(nx * strength * 2);
      setY(ny * strength * 2);
    }

    function handleLeave() {
      setX?.(0);
      setY?.(0);
    }

    loadGsap().then(({ gsap }) => {
      if (cancelled || !el) return;
      gsap.set(el, { x: 0, y: 0 }); // primes the transform cache before the first quickTo call
      setX = gsap.quickTo(el, "x", { duration: 0.6, ease: "power3" });
      setY = gsap.quickTo(el, "y", { duration: 0.6, ease: "power3" });
      hero.addEventListener("mousemove", handleMove);
      hero.addEventListener("mouseleave", handleLeave);
    });

    return () => {
      cancelled = true;
      hero.removeEventListener("mousemove", handleMove);
      hero.removeEventListener("mouseleave", handleLeave);
    };
  }, []);

  return (
    <div ref={parallaxRef} className={className}>
      <div ref={floatRef}>{children}</div>
    </div>
  );
}
