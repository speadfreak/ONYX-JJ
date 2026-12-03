"use client";

import { useEffect, useRef } from "react";
import { getLenis } from "@/components/providers/smooth-scroll";

/**
 * Site-wide scroll progress — a hairline champagne-gold bar pinned to the
 * very top of the viewport (z-index above the header).
 *
 * v6 engineering notes:
 *  - the bar is updated by WRITING a transform directly to the DOM node —
 *    zero React state, zero re-renders while scrolling
 *  - subscribes to Lenis's scroll stream when smooth scroll is active and
 *    falls back to a passive, rAF-throttled window scroll listener otherwise
 *    (reduced-motion visitors)
 *  - transform-only, GPU-composited — it can never interfere with scrolling
 */
export function ScrollProgress() {
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const bar = barRef.current;
    if (!bar) return;

    const apply = (progress: number) => {
      /* scaleX is cheaper than width — no layout, pure compositor */
      bar.style.transform = `scaleX(${Math.min(1, Math.max(0, progress))})`;
    };

    const lenis = getLenis();
    if (lenis) {
      const onScroll = (instance: { progress: number }) => apply(instance.progress);
      lenis.on("scroll", onScroll);
      apply(lenis.progress || 0);
      return () => {
        lenis.off("scroll", onScroll);
      };
    }

    /* Native-scroll fallback (reduced-motion path). */
    let ticking = false;
    const update = () => {
      ticking = false;
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      apply(max > 0 ? window.scrollY / max : 0);
    };
    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-[82] h-[2px]">
      <div
        ref={barRef}
        className="h-full w-full origin-left scale-x-0 bg-gradient-to-r from-gold-dark via-gold to-gold-light shadow-[0_0_6px_rgba(212,168,87,0.55)]"
        style={{ willChange: "transform" }}
      />
    </div>
  );
}
