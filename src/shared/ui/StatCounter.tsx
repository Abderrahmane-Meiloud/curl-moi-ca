"use client";

import { useEffect, useRef } from "react";
import { loadGsap, prefersReducedMotion } from "@/shared/ui/gsap-client";

type StatCounterProps = {
  /** The real, final value as the service already computes it (e.g. "6", "80"). */
  value: string;
};

/**
 * Renders `value` and, if it parses as a whole number, counts up to it
 * from 0 once the element scrolls into view (ScrollTrigger, `once: true`
 * — ScrollTrigger auto-fires immediately if the element is already in
 * view on mount, which is the common case here since stats sit near the
 * top of the page). Non-numeric or under `prefers-reduced-motion`: the
 * real value is rendered directly, no animation, no ScrollTrigger.
 */
export function StatCounter({ value }: StatCounterProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const target = Number(value);
  const isCountable = Number.isFinite(target) && String(target) === value;

  useEffect(() => {
    const el = ref.current;
    if (!el || !isCountable || prefersReducedMotion()) return;

    let cancelled = false;
    let tween: gsap.core.Tween | undefined;

    loadGsap().then(({ gsap }) => {
      if (cancelled || !ref.current) return;
      const counter = { val: 0 };
      tween = gsap.to(counter, {
        val: target,
        duration: 1.2,
        ease: "power1.out",
        onUpdate: () => {
          if (ref.current) ref.current.textContent = String(Math.round(counter.val));
        },
        scrollTrigger: {
          trigger: ref.current,
          start: "top 90%",
          once: true,
        },
      });
    });

    return () => {
      cancelled = true;
      tween?.scrollTrigger?.kill();
      tween?.kill();
    };
  }, [isCountable, target]);

  return <span ref={ref}>{value}</span>;
}
