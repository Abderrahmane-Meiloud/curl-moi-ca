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
 * Wraps a single interactive child (a hero/CTA button) and, on devices
 * with a real mouse (`hover: hover` + `pointer: fine` — never touch),
 * nudges it toward the pointer while hovered ("magnetic" hover) and eases
 * back to rest on leave. No-op under `prefers-reduced-motion` or on touch
 * devices: the child keeps its normal CSS hover/focus styles either way,
 * this only adds the extra translate.
 *
 * Uses `gsap.quickTo` (not a fresh `gsap.to` per `mousemove` event): it
 * builds one reusable, optimized setter per axis up front, which is the
 * performant way to drive a tween from a high-frequency event.
 */
export function MagneticButton({ children, className, strength = 0.35 }: MagneticButtonProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion() || !hasFinePointer()) return;

    let cancelled = false;
    let gsapRef: typeof import("gsap").gsap | undefined;
    let setX: ((value: number) => void) | undefined;
    let setY: ((value: number) => void) | undefined;

    function handleMove(event: MouseEvent) {
      if (!el || !setX || !setY) return;
      const rect = el.getBoundingClientRect();
      const relX = event.clientX - (rect.left + rect.width / 2);
      const relY = event.clientY - (rect.top + rect.height / 2);
      setX(relX * strength);
      setY(relY * strength);
    }

    function handleLeave() {
      setX?.(0);
      setY?.(0);
    }

    loadGsap().then(({ gsap }) => {
      if (cancelled || !el) return;
      gsapRef = gsap;
      gsap.set(el, { x: 0, y: 0 }); // primes the transform cache before the first quickTo call
      setX = gsap.quickTo(el, "x", { duration: 0.3, ease: "power2" });
      setY = gsap.quickTo(el, "y", { duration: 0.3, ease: "power2" });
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
