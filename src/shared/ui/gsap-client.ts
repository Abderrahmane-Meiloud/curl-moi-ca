"use client";

type GsapModules = {
  gsap: typeof import("gsap").gsap;
  ScrollTrigger: typeof import("gsap/ScrollTrigger").ScrollTrigger;
  SplitText: typeof import("gsap/SplitText").SplitText;
};

let modulesPromise: Promise<GsapModules> | null = null;

/**
 * Dynamically imports GSAP + ScrollTrigger + SplitText and registers the
 * plugins exactly once, however many animated components call this. Always
 * called from inside a client-component effect, never at module top level,
 * so GSAP (which touches `window`) never enters the server/SSR bundle path.
 */
export function loadGsap(): Promise<GsapModules> {
  if (!modulesPromise) {
    modulesPromise = Promise.all([
      import("gsap"),
      import("gsap/ScrollTrigger"),
      import("gsap/SplitText"),
    ]).then(([gsapModule, scrollTriggerModule, splitTextModule]) => {
      const { gsap } = gsapModule;
      const { ScrollTrigger } = scrollTriggerModule;
      const { SplitText } = splitTextModule;
      gsap.registerPlugin(ScrollTrigger, SplitText);
      return { gsap, ScrollTrigger, SplitText };
    }).catch((error: unknown) => {
      // A failed chunk fetch (e.g. network suspended) must not be cached forever:
      // let the next caller retry.
      modulesPromise = null;
      throw error;
    });
  }
  return modulesPromise;
}

/** Client-only; never call during render, only from an effect. */
export function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** True on devices with a real, hover-capable pointer (desktop mice, not touch/coarse pointers). */
export function hasFinePointer(): boolean {
  return window.matchMedia("(hover: hover) and (pointer: fine)").matches;
}
