"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import Lenis from "lenis";
import { onyxTicker } from "@/lib/onyx/ticker";

/**
 * Site-wide smooth inertia scroll (Lenis), driven by the shared Onyx
 * ticker — the site's single coordinated rAF loop (v6 performance rescue).
 *
 * v6 removals:
 *  - GSAP + ScrollTrigger are gone. Nothing on the site ever used a
 *    ScrollTrigger animation — the plugin cost real bundle weight and a
 *    layout recalculation on every route change for nothing.
 *  - No second rAF loop of our own; Lenis rides the shared ticker.
 *
 * Exports imperative helpers so any component (preloader, mobile menu…)
 * can pause/resume scrolling.
 */

let lenisInstance: Lenis | null = null;

export function getLenis(): Lenis | null {
  return lenisInstance;
}

export function stopScroll(): void {
  lenisInstance?.stop();
  if (typeof document !== "undefined") document.documentElement.style.overflow = "hidden";
}

export function startScroll(): void {
  lenisInstance?.start();
  if (typeof document !== "undefined") document.documentElement.style.overflow = "";
}

export function SmoothScroll() {
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return; // native scroll for reduced-motion users

    const lenis = new Lenis({
      lerp: 0.11,
      smoothWheel: true,
      wheelMultiplier: 1,
      touchMultiplier: 1.4,
    });
    lenisInstance = lenis;

    /* One loop for everything: Lenis + cursor + any future subscribers.
       CRITICAL: Lenis.raf expects an ABSOLUTE clock timestamp in ms (the
       rAF `now`), not a per-frame delta — its internal math derives
       deltaTime by subtracting the previous timestamp, so feeding it a
       delta collapses to ~±1ms per frame and scrolling grinds to a
       stuttering crawl. */
    const unsub = onyxTicker.add((timeMs) => {
      lenis.raf(timeMs);
    });

    return () => {
      unsub();
      lenis.destroy();
      lenisInstance = null;
    };
  }, []);

  return null;
}
