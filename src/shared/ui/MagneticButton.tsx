"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { loadGsap, hasFinePointer, prefersReducedMotion } from "@/shared/ui/gsap-client";

type MagneticButtonProps = {
  children: ReactNode;
  className?: string;
  /** How far the button can be pulled toward the pointer, in px. */
  strength?: number;
};

/**
 * Wraps a single interactive child (the hero CTA) and, on devices with a
 * real mouse (`hover: hover` + `pointer: fine` — never touch), nudges it
 * toward the pointer while hovered ("magnetic" hover) and eases back to
 * rest on leave. No-op under `prefers-reduced-motion` or on touch devices:
 * the child keeps its normal CSS hover/focus styles either way, this only
 * adds the extra translate.
 */
export function MagneticButton({ children, className, strength = 0.35 }: MagneticButtonProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion() || !hasFinePointer()) return;

    let cancelled = false;
    let gsapRef: typeof import("gsap").gsap | undefined;

    function handleMove(event: MouseEvent) {
      if (!gsapRef || !el) return;
      const rect = el.getBoundingClientRect();
      const relX = event.clientX - (rect.left + rect.width / 2);
      const relY = event.clientY - (rect.top + rect.height / 2);
      gsapRef.to(el, { x: relX * strength, y: relY * strength, duration: 0.3, ease: "power2.out" });
    }

    function handleLeave() {
      if (!gsapRef || !el) return;
      gsapRef.to(el, { x: 0, y: 0, duration: 0.4, ease: "power3.out" });
    }

    loadGsap().then(({ gsap }) => {
      if (cancelled || !el) return;
      gsapRef = gsap;
      el.addEventListener("mousemove", handleMove);
      el.addEventListener("mouseleave", handleLeave);
      // Lets tests (a real pointer has no equivalent "ready" event) wait
      // for listeners to be attached before simulating mouse movement.
      el.dataset.magneticReady = "true";
    });

    return () => {
      cancelled = true;
      el.removeEventListener("mousemove", handleMove);
      el.removeEventListener("mouseleave", handleLeave);
      gsapRef?.killTweensOf(el);
      delete el.dataset.magneticReady;
    };
  }, [strength]);

  return (
    <div ref={ref} className={className} style={{ display: "inline-block" }}>
      {children}
    </div>
  );
}
