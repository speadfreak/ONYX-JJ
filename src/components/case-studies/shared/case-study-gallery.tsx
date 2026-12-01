"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight, Expand, X } from "lucide-react";
import { Reveal } from "@/components/motion/reveal";
import type { Project } from "@/lib/data/projects";
import { cn } from "@/lib/utils";

const EASE = [0.22, 1, 0.36, 1] as const;

/**
 * Real-product screenshot gallery for case studies — editorial grid plus a
 * cinematic lightbox (arrow keys / esc / prev-next). Only renders when the
 * project actually has screenshots.
 */
export function CaseStudyGallery({
  project,
}: {
  project: Pick<Project, "title" | "accent" | "gallery">;
}) {
  const images = project.gallery ?? [];
  const [open, setOpen] = useState<number | null>(null);

  const close = useCallback(() => setOpen(null), []);
  const step = useCallback(
    (dir: -1 | 1) =>
      setOpen((cur) => (cur === null ? null : (cur + dir + images.length) % images.length)),
    [images.length]
  );

  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, close, step]);

  if (images.length === 0) return null;

  return (
    <Reveal className="my-4">
      <p className="font-mono text-[11px] uppercase tracking-[0.32em] text-muted-foreground">
        Live product — real screens
      </p>

      <div
        className={cn(
          "mt-6 grid gap-4",
          images.length === 1 ? "grid-cols-1" : "grid-cols-1 sm:grid-cols-2"
        )}
      >
        {images.map((src, i) => (
          <button
            key={src}
            type="button"
            aria-label={`Open screenshot ${i + 1} of ${project.title}`}
            onClick={() => setOpen(i)}
            className={cn(
              "group relative overflow-hidden rounded-xl border border-white/8 bg-onyx-900 transition-[border-color,box-shadow] duration-500",
              "hover:border-gold/40 hover:shadow-[0_0_48px_-12px_rgba(212,168,87,0.35)]",
              "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-gold/70"
            )}
          >
            <span className="relative block aspect-[16/9]">
              <Image
                src={src}
                alt={`${project.title} — product screenshot ${i + 1}`}
                fill
                sizes="(max-width: 640px) 100vw, 50vw"
                className="object-cover object-top transition-transform duration-[900ms] ease-out group-hover:scale-[1.04]"
              />
            </span>
            <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-onyx-950/50 via-transparent to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
            <span className="absolute bottom-3 right-3 flex h-9 w-9 items-center justify-center rounded-full border border-gold/40 bg-onyx-950/70 opacity-0 backdrop-blur-sm transition-all duration-500 group-hover:opacity-100">
              <Expand className="h-4 w-4 text-gold" aria-hidden />
            </span>
          </button>
        ))}
      </div>

      {/* ── Lightbox ── */}
      <AnimatePresence>
        {open !== null && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={`${project.title} screenshot viewer`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="fixed inset-0 z-[90] flex items-center justify-center bg-onyx-950/95 p-4 backdrop-blur-md sm:p-10"
            onClick={close}
          >
            <button
              type="button"
              aria-label="Close viewer"
              onClick={close}
              className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-onyx-900/80 text-foreground transition-colors hover:border-gold/50 hover:text-gold sm:right-6 sm:top-6"
            >
              <X className="h-5 w-5" aria-hidden />
            </button>

            {images.length > 1 && (
              <>
                <button
                  type="button"
                  aria-label="Previous screenshot"
                  onClick={(e) => {
                    e.stopPropagation();
                    step(-1);
                  }}
                  className="absolute left-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-onyx-900/80 text-foreground transition-colors hover:border-gold/50 hover:text-gold sm:left-6"
                >
                  <ChevronLeft className="h-5 w-5" aria-hidden />
                </button>
                <button
                  type="button"
                  aria-label="Next screenshot"
                  onClick={(e) => {
                    e.stopPropagation();
                    step(1);
                  }}
                  className="absolute right-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-onyx-900/80 text-foreground transition-colors hover:border-gold/50 hover:text-gold sm:right-6"
                >
                  <ChevronRight className="h-5 w-5" aria-hidden />
                </button>
              </>
            )}

            <motion.div
              key={open}
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{ duration: 0.35, ease: EASE }}
              className="relative max-h-[86vh] w-full max-w-5xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="relative aspect-[16/9] overflow-hidden rounded-xl border border-white/10 shadow-[0_0_80px_-20px_rgba(212,168,87,0.4)]">
                <Image
                  src={images[open]}
                  alt={`${project.title} — product screenshot ${open + 1}`}
                  fill
                  sizes="90vw"
                  className="object-cover object-top"
                  priority
                />
              </div>
              <p className="mt-4 text-center font-mono text-[11px] uppercase tracking-[0.3em] text-muted-foreground">
                {project.title} — {open + 1} / {images.length}
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </Reveal>
  );
}
