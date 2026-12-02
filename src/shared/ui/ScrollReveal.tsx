"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { loadGsap, prefersReducedMotion } from "@/shared/ui/gsap-client";

type ScrollRevealProps = {
  children: ReactNode;
  className?: string;
  /** The wrapping element tag. Defaults to "div"; use "ul" for a list of cards. */
  as?: "div" | "ul";
};

/**
 * Reveals its direct children (e.g. a grid of resource cards) with a
 * rise+fade stagger as the container scrolls into view (ScrollTrigger,
 * `once: true` — plays at most once, never re-triggers on scroll back
 * up/down). Skipped entirely under `prefers-reduced-motion`; content is
 * already present in the server-rendered HTML regardless.
 */
export function ScrollReveal({ children, className, as: Tag = "div" }: ScrollRevealProps) {
  const containerRef = useRef<HTMLDivElement & HTMLUListElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const targets = Array.from(container.children);
    if (prefersReducedMotion() || targets.length === 0) return;

    let cancelled = false;
    let tween: gsap.core.Tween | undefined;

    loadGsap().then(({ gsap }) => {
      if (cancelled) return;
      tween = gsap.fromTo(
        targets,
        { opacity: 0, y: 24 },
        {
          opacity: 1,
          y: 0,
          duration: 0.6,
          ease: "power2.out",
          stagger: 0.1,
          scrollTrigger: { trigger: container, start: "top 85%", once: true },
        }
      );
    });

    return () => {
      cancelled = true;
      tween?.scrollTrigger?.kill();
      tween?.kill();
    };
  }, []);

  return (
    <Tag ref={containerRef} className={className}>
      {children}
    </Tag>
  );
}
