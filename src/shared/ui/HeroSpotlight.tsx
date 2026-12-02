"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { loadGsap, hasFinePointer, prefersReducedMotion } from "@/shared/ui/gsap-client";

type HeroSpotlightProps = {
  children: ReactNode;
  className?: string;
  as?: "div" | "section";
};

/**
 * Wraps the hero section and adds one pointer-reactive radial gradient —
 * both the "mouse-following spotlight" and the "interactive gradient
 * following cursor movement" are the same visual effect (a gradient whose
 * center tracks the cursor); building two separate systems for the same
 * motion would be redundant. Position is tracked via two GSAP `quickTo`
 * setters (cheap, reusable tween functions — the right tool for
 * once-per-animation-frame updates, vs. creating a new tween per
 * mousemove event) writing `--mx`/`--my` CSS custom properties that
 * `.hero-spotlight` in `globals.css` reads. No-op on touch devices or
 * under `prefers-reduced-motion`: the gradient then just stays at its
 * CSS-default centered position, static.
 */
export function HeroSpotlight({ children, className, as: Tag = "div" }: HeroSpotlightProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion() || !hasFinePointer()) return;

    let cancelled = false;
    let setX: ((value: number) => void) | undefined;
    let setY: ((value: number) => void) | undefined;

    function handleMove(event: MouseEvent) {
      if (!el || !setX || !setY) return;
      const rect = el.getBoundingClientRect();
      setX(((event.clientX - rect.left) / rect.width) * 100);
      setY(((event.clientY - rect.top) / rect.height) * 100);
    }

    function handleLeave() {
      setX?.(50);
      setY?.(50);
    }

    loadGsap().then(({ gsap }) => {
      if (cancelled || !el) return;
      const state = { x: 50, y: 50 };
      const applyToElement = () => {
        el.style.setProperty("--mx", `${state.x}%`);
        el.style.setProperty("--my", `${state.y}%`);
      };
      setX = gsap.quickTo(state, "x", { duration: 0.5, ease: "power3", onUpdate: applyToElement });
      setY = gsap.quickTo(state, "y", { duration: 0.5, ease: "power3", onUpdate: applyToElement });
      el.addEventListener("mousemove", handleMove);
      el.addEventListener("mouseleave", handleLeave);
      // Readiness signal: GSAP loads asynchronously, so pointer events before this
      // point are ignored. Lets tests (and tooling) wait deterministically.
      el.dataset.pointerReady = "true";
    });

    return () => {
      cancelled = true;
      delete el.dataset.pointerReady;
      el.removeEventListener("mousemove", handleMove);
      el.removeEventListener("mouseleave", handleLeave);
    };
  }, []);

  return (
    <Tag ref={ref} className={className}>
      <div aria-hidden className="hero-spotlight" />
      {children}
    </Tag>
  );
}
