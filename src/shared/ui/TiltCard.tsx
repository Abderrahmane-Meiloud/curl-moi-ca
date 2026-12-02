"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { loadGsap, hasFinePointer, prefersReducedMotion } from "@/shared/ui/gsap-client";

type TiltCardProps = {
  children: ReactNode;
  className?: string;
  /** The wrapping element tag. Defaults to "div"; use "li" for a card inside a list. */
  as?: "div" | "li";
  /** Maximum tilt, in degrees, at the card's edge. */
  maxTilt?: number;
};

/**
 * Wraps a single card and, on devices with a real mouse, applies a subtle
 * 3D tilt that follows the pointer within the card's own bounds (plus a
 * small hover lift), via `gsap.quickTo` — cheap, reusable setters for a
 * high-frequency `mousemove`, instead of building a fresh tween per event.
 * Two naming details that matter for quickTo's fast-update path (each one
 * otherwise logs a harmless but noisy GSAP console warning):
 *  - `rotationX`/`rotationY`, GSAP's canonical names — not the `rotateX`/
 *    `rotateY` CSS-alias spelling, which resolves to the canonical name
 *    too late for quickTo's property-tween cache lookup.
 *  - `scaleX`/`scaleY` tweened separately, not the `scale` shorthand —
 *    `scale` is itself a compound alias for both, which quickTo's
 *    fast-update path can't target directly (this is the literal GSAP
 *    warning's own advice: "not eligible for reset. Try splitting into
 *    individual properties").
 * Eases back to flat on leave. No-op under `prefers-reduced-motion` or on
 * touch devices, where tilt has no meaning.
 */
export function TiltCard({ children, className, as: Tag = "div", maxTilt = 8 }: TiltCardProps) {
  const ref = useRef<HTMLDivElement & HTMLLIElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion() || !hasFinePointer()) return;

    let cancelled = false;
    let gsapRef: typeof import("gsap").gsap | undefined;
    let setRotateX: ((value: number) => void) | undefined;
    let setRotateY: ((value: number) => void) | undefined;
    let setScaleX: ((value: number) => void) | undefined;
    let setScaleY: ((value: number) => void) | undefined;

    function handleMove(event: MouseEvent) {
      if (!el || !setRotateX || !setRotateY) return;
      const rect = el.getBoundingClientRect();
      const px = (event.clientX - rect.left) / rect.width;
      const py = (event.clientY - rect.top) / rect.height;
      setRotateY((px - 0.5) * maxTilt * 2);
      setRotateX(-(py - 0.5) * maxTilt * 2);
    }

    function handleEnter() {
      setScaleX?.(1.03);
      setScaleY?.(1.03);
    }

    function handleLeave() {
      setRotateX?.(0);
      setRotateY?.(0);
      setScaleX?.(1);
      setScaleY?.(1);
    }

    loadGsap().then(({ gsap }) => {
      if (cancelled || !el) return;
      gsapRef = gsap;
      gsap.set(el, { transformPerspective: 800, rotationX: 0, rotationY: 0, scaleX: 1, scaleY: 1 });
      setRotateX = gsap.quickTo(el, "rotationX", { duration: 0.4, ease: "power3" });
      setRotateY = gsap.quickTo(el, "rotationY", { duration: 0.4, ease: "power3" });
      setScaleX = gsap.quickTo(el, "scaleX", { duration: 0.3, ease: "power2" });
      setScaleY = gsap.quickTo(el, "scaleY", { duration: 0.3, ease: "power2" });
      el.addEventListener("mousemove", handleMove);
      el.addEventListener("mouseenter", handleEnter);
      el.addEventListener("mouseleave", handleLeave);
    });

    return () => {
      cancelled = true;
      el.removeEventListener("mousemove", handleMove);
      el.removeEventListener("mouseenter", handleEnter);
      el.removeEventListener("mouseleave", handleLeave);
      gsapRef?.killTweensOf(el);
    };
  }, [maxTilt]);

  return (
    <Tag ref={ref} className={className}>
      {children}
    </Tag>
  );
}
