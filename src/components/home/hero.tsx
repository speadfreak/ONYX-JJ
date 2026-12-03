"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { useCallback, useRef, useState } from "react";
import { motion, useMotionValue, useSpring } from "framer-motion";
import { TextSwap } from "@/components/home/text-swap";
import { PortalFallback } from "@/components/home/portal-fallback";
import { GemReward, playGemChime } from "@/components/easter-egg/gem-reward";
import { GEM_FACTS } from "@/lib/data/gem-facts";
import { useExperience } from "@/lib/store/experience";
import {
  useIsLowEnd,
  useIsMobile,
  useMounted,
  usePrefersReducedMotion,
} from "@/lib/hooks";
import type { HomeContentData } from "@/lib/content";

/* Client-only WebGL portal — never touches the server bundle. */
const OnyxPortalScene = dynamic(
  () => import("@/components/three/onyx-portal-scene"),
  { ssr: false }
);

const EASE = [0.22, 1, 0.36, 1] as const;

/* Intro timeline (seconds) — mirrors the WebGL scene's own choreography. */
const T = {
  eyebrow: 1.7,
  joseph: 2.0,
  james: 2.3,
  title: 2.7,
  body: 3.0,
  cue: 3.4,
};

/* Deterministic golden motes (SSR-safe — no Math.random at render). */
const MOTES = [
  { left: "6%", top: "26%", dx: "26px", dy: "-170px", dur: "17s", delay: "1s", op: 0.4 },
  { left: "13%", top: "58%", dx: "-20px", dy: "-150px", dur: "21s", delay: "4s", op: 0.3 },
  { left: "22%", top: "80%", dx: "18px", dy: "-140px", dur: "19s", delay: "7s", op: 0.35 },
  { left: "33%", top: "18%", dx: "-14px", dy: "-120px", dur: "23s", delay: "2.5s", op: 0.28 },
  { left: "44%", top: "66%", dx: "22px", dy: "-160px", dur: "18s", delay: "9s", op: 0.3 },
  { left: "58%", top: "12%", dx: "-18px", dy: "-130px", dur: "20s", delay: "5.5s", op: 0.26 },
  { left: "70%", top: "74%", dx: "16px", dy: "-150px", dur: "22s", delay: "3s", op: 0.3 },
  { left: "86%", top: "40%", dx: "-12px", dy: "-125px", dur: "16s", delay: "8s", op: 0.24 },
  { left: "92%", top: "10%", dx: "14px", dy: "-110px", dur: "19s", delay: "6s", op: 0.2 },
] as const;

export interface HeroProps {
  content: Pick<
    HomeContentData,
    | "kicker"
    | "headlineLine1"
    | "headlineLine2"
    | "roles"
    | "subheadline"
    | "ctaPrimaryLabel"
    | "ctaPrimaryHref"
    | "ctaSecondaryLabel"
    | "ctaSecondaryHref"
  >;
  /** Managed media from /admin/settings */
  media: {
    videoEnabled: boolean;
    videoSrc: string;
    poster: string;
    posterIsCustom?: boolean;
  };
  profileImage: string;
  live: { status: boolean; url: string };
}

/* ── magnetic pull wrapper for the CTAs ─────────────────────────────── */
/* v6 perf: the element rect is measured ONCE per hover (pointerenter) and
   reused for the whole gesture — no getBoundingClientRect on every move. */
function Magnetic({ children }: { children: React.ReactNode }) {
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const x = useSpring(mx, { stiffness: 160, damping: 14, mass: 0.4 });
  const y = useSpring(my, { stiffness: 160, damping: 14, mass: 0.4 });
  const rect = useRef<DOMRect | null>(null);
  return (
    <motion.div
      style={{ x, y }}
      onPointerEnter={(e) => {
        rect.current = e.currentTarget.getBoundingClientRect();
      }}
      onMouseMove={(e) => {
        const r = rect.current;
        if (!r) return;
        mx.set((e.clientX - (r.left + r.width / 2)) * 0.22);
        my.set((e.clientY - (r.top + r.height / 2)) * 0.28);
      }}
      onMouseLeave={() => {
        rect.current = null;
        mx.set(0);
        my.set(0);
      }}
    >
      {children}
    </motion.div>
  );
}

export function Hero({ content, media, profileImage, live }: HeroProps) {
  const isMobile = useIsMobile();
  const reduce = usePrefersReducedMotion();
  const lowEnd = useIsLowEnd();
  const mounted = useMounted();

  /* The intro choreography only runs once the visitor has entered through
     the preloader gate — otherwise it would play behind the overlay. */
  const entered = useExperience((s) => s.entered);
  const on = reduce ? 0 : 1;

  /* Full WebGL portal only for capable desktops; everyone else gets the
     engineered 2D portal. */
  const showPortal3D = mounted && !isMobile && !reduce && !lowEnd;

  /* Video plays only when JJ explicitly enabled it AND uploaded a custom
     loop. The bundled placeholder loop is retired — the obsidian universe
     is the hero's atmosphere now. A custom poster (no video) still shows,
     dimmed, as an atmospheric layer. */
  const showVideo = Boolean(media.videoEnabled && media.videoSrc);

  /* ── Easter egg: portal click → reward (chime, facts, tracking) ── */
  const [rewardOpen, setRewardOpen] = useState(false);
  const [factIndex, setFactIndex] = useState(-1);
  const [justUnlocked, setJustUnlocked] = useState(false);

  const handlePortalFound = useCallback(() => {
    const exp = useExperience.getState();
    playGemChime(exp.muted);
    setJustUnlocked(!exp.gemUnlocked);
    exp.unlockGem();
    void fetch("/api/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "gem" }),
      keepalive: true,
    }).catch(() => {});
    setFactIndex((i) => (i + 1) % GEM_FACTS.length);
    setRewardOpen(true);
  }, []);

  const closeReward = useCallback(() => setRewardOpen(false), []);
  const currentFact = GEM_FACTS[factIndex] ?? GEM_FACTS[0];

  /* line reveal helper — per-character rise from a clipping mask.
     v6 perf: no per-character will-change — that pinned ~20 permanent
     compositor layers for a one-shot intro. */
  const line = (text: string, baseDelay: number, gold: boolean) => (
    <span aria-hidden className="block overflow-hidden pb-[0.08em]">
      {text.split("").map((ch, i) => (
        <motion.span
          key={i}
          className={`inline-block ${gold ? "gold-sweep" : "text-[#F0EDE6]"}`}
          initial={{ y: "112%" }}
          animate={entered ? { y: "0%" } : { y: "112%" }}
          transition={{ duration: 1.0, delay: on * (baseDelay + i * 0.035), ease: EASE }}
        >
          {ch === " " ? "\u00A0" : ch}
        </motion.span>
      ))}
    </span>
  );

  const fade = (delay: number, extra = {}) => ({
    initial: { opacity: 0, y: 18 },
    animate: entered ? { opacity: 1, y: 0 } : { opacity: 0, y: 18 },
    transition: { duration: 0.9, delay: on * delay, ease: EASE, ...extra },
  });

  /* ── the CTA pair — rendered once for desktop (left column) and once
     for the dedicated mobile composition (below the portal). Pure links,
     no state — duplication costs nothing. ── */
  const ctaNodes = (
    <>
      <Magnetic>
        <Link
          href={content.ctaPrimaryHref}
          data-cursor="hover"
          className="group relative inline-flex items-center gap-2.5 overflow-hidden rounded-md bg-gold px-8 py-4 text-sm font-semibold tracking-wide text-onyx-950 transition-all duration-300 hover:bg-gold-light hover:shadow-[0_0_46px_-8px_rgba(212,168,87,0.65)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-[#050609]"
        >
          <span
            aria-hidden
            className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/30 to-transparent transition-transform duration-700 ease-out group-hover:translate-x-full"
          />
          <span className="relative">{content.ctaPrimaryLabel}</span>
          <ArrowRight
            aria-hidden
            className="relative h-4 w-4 transition-transform duration-300 group-hover:translate-x-1"
          />
        </Link>
      </Magnetic>
      <Magnetic>
        <Link
          href={content.ctaSecondaryHref}
          data-cursor="hover"
          className="group inline-flex items-center gap-2.5 rounded-md border border-white/15 bg-transparent px-8 py-4 text-sm font-semibold tracking-wide text-foreground transition-all duration-300 hover:border-gold/60 hover:bg-gold/[0.06] hover:text-gold-light hover:shadow-[0_0_36px_-14px_rgba(212,168,87,0.4)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-[#050609]"
        >
          {content.ctaSecondaryLabel}
          <ArrowUpRight
            aria-hidden
            className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
          />
        </Link>
      </Magnetic>
    </>
  );

  return (
    <section
      id="hero"
      className="relative flex min-h-[100svh] items-center overflow-hidden bg-[#050609]"
    >
      {/* ══ THE OBSIDIAN UNIVERSE — six engineered layers ══════════════ */}

      {/* LAYER 1 — base obsidian depth */}
      <div
        aria-hidden
        className="absolute inset-0 z-0 bg-[radial-gradient(120%_90%_at_50%_0%,#0a0b10_0%,#050609_55%,#030406_100%)]"
      />

      {/* LAYER 2 — JJ's managed media (custom loop/poster), dimmed to an
          atmospheric whisper so admin uploads stay part of the scene */}
      {showVideo ? (
        <video
          ref={(el) => {
            if (el) el.muted = true;
          }}
          autoPlay
          muted
          loop
          playsInline
          poster={media.poster}
          aria-hidden
          className="absolute inset-0 z-0 h-full w-full object-cover opacity-20"
        />
      ) : (
        media.posterIsCustom && (
          <div aria-hidden className="absolute inset-0 z-0 overflow-hidden">
            <img
              src={media.poster}
              alt=""
              loading="eager"
              decoding="async"
              className="h-full w-full scale-110 object-cover opacity-15 blur-[2px]"
            />
          </div>
        )
      )}

      {/* LAYER 3 — atmospheric illumination behind the centerpiece */}
      <div
        aria-hidden
        className={`absolute right-[-6%] top-1/2 z-[1] h-[64vw] w-[64vw] -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(212,168,87,0.10),rgba(212,168,87,0.03)_45%,transparent_68%)] lg:right-[2%] ${
          reduce ? "" : "animate-pulse-soft"
        }`}
        style={reduce ? undefined : { animationDuration: "9s" }}
      />

      {/* LAYER 4 — cinematic smoke (charcoal, gold-kissed) */}
      <div aria-hidden className="absolute inset-0 z-[1] overflow-hidden">
        <div className="jj-smoke-blob jj-smoke-a right-[6%] top-[6%] h-[46%] w-[46%] opacity-90" />
        <div className="jj-smoke-blob jj-smoke-b bottom-[-14%] right-[16%] h-[52%] w-[52%] opacity-80" />
        <div className="jj-smoke-blob jj-smoke-c left-[-10%] bottom-[4%] h-[36%] w-[36%] opacity-50" />
        <div className="jj-smoke-blob jj-smoke-b left-[12%] top-[-12%] h-[30%] w-[30%] opacity-40" />
      </div>

      {/* LAYER 5 — faint topographic structure behind the portal */}
      <svg
        aria-hidden
        viewBox="0 0 200 200"
        className={`absolute right-[-8%] top-1/2 z-[1] hidden h-[58vw] w-[58vw] -translate-y-1/2 opacity-[0.06] md:block ${
          reduce ? "" : "animate-spin-slower"
        }`}
        style={reduce ? undefined : { animationDuration: "160s" }}
      >
        <g fill="none" stroke="#D4A857" strokeWidth="0.4">
          <circle cx="100" cy="100" r="92" strokeDasharray="2 5" />
          <circle cx="100" cy="100" r="78" strokeDasharray="1 7" />
          <circle cx="100" cy="100" r="60" strokeDasharray="3 9" />
          <path d="M100 8 L192 100 L100 192 L8 100 Z" strokeOpacity="0.7" />
          <path d="M100 40 L160 100 L100 160 L40 100 Z" strokeOpacity="0.5" />
        </g>
      </svg>

      {/* LAYER 6 — cinematic light shaft */}
      <div
        aria-hidden
        className="absolute inset-0 z-[2] bg-[linear-gradient(115deg,transparent_42%,rgba(233,203,134,0.05)_50%,rgba(233,203,134,0.02)_54%,transparent_62%)]"
      />

      {/* legibility vignettes */}
      <div aria-hidden className="absolute inset-0 z-[3] bg-gradient-to-r from-[#050609]/85 via-[#050609]/20 to-transparent" />
      <div aria-hidden className="absolute inset-x-0 bottom-0 z-[3] h-36 bg-gradient-to-b from-transparent to-[#050609]" />

      {/* floating golden dust (DOM motes — the WebGL scene adds its own) */}
      <div aria-hidden className="absolute inset-0 z-[4]">
        {MOTES.map((m, i) => (
          <span
            key={i}
            className="particle absolute h-[3px] w-[3px] rounded-full bg-gold"
            style={
              {
                left: m.left,
                top: m.top,
                "--p-x": m.dx,
                "--p-y": m.dy,
                "--p-dur": m.dur,
                "--p-delay": m.delay,
                "--p-opacity": m.op,
                boxShadow: "0 0 6px 1px rgba(212,168,87,0.45)",
              } as React.CSSProperties
            }
          />
        ))}
      </div>

      {/* ══ COMPOSITION ═══════════════════════════════════════════════ */}
      <div className="relative z-10 mx-auto grid w-full max-w-[88rem] grid-cols-1 items-center gap-10 px-5 pb-20 pt-28 sm:px-8 lg:grid-cols-[1.08fr_0.92fr] lg:gap-2 lg:py-0 xl:px-12">
        {/* ── LEFT — editorial typography block ── */}
        <div className="min-w-0">
          {/* eyebrow */}
          <motion.div {...fade(T.eyebrow)} className="flex flex-wrap items-center gap-4">
            <span aria-hidden className="h-px w-12 shrink-0 bg-gradient-to-r from-gold to-transparent" />
            <p className="font-mono text-[10px] uppercase tracking-[0.55em] text-gold sm:text-[11px]">
              {content.kicker}
            </p>
            {live.status && (
              <a
                href={live.url || "#"}
                target={live.url ? "_blank" : undefined}
                rel={live.url ? "noreferrer noopener" : undefined}
                className="flex items-center gap-2 rounded-full border border-gold/40 bg-gold/10 px-3 py-1 transition-colors duration-300 hover:border-gold/70 hover:bg-gold/15"
                aria-label="JJ is live now — join the stream"
              >
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-gold opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-gold" />
                </span>
                <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.3em] text-gold">
                  LIVE
                </span>
              </a>
            )}
          </motion.div>

          {/* JOSEPH JAMES — the name, monumental */}
          <h1 className="mt-7 font-display text-[clamp(3.3rem,10.5vw,8.4rem)] font-semibold leading-[0.92] tracking-[-0.015em] lg:text-[clamp(3.6rem,6.6vw,7.6rem)]">
            <span className="sr-only">
              Joseph James — fullstack developer, forex trader &amp; streamer
            </span>
            {line(content.headlineLine1, T.joseph, false)}
            {line(content.headlineLine2, T.james, true)}
          </h1>

          {/* professional title — italic serif, gold accent line */}
          <motion.div {...fade(T.title)} className="mt-6 flex items-center gap-4">
            <span aria-hidden className="h-px w-14 shrink-0 bg-gradient-to-r from-gold via-gold to-transparent" />
            <TextSwap
              words={content.roles.length ? content.roles : ["Fullstack Developer"]}
              className="font-display text-[1.45rem] italic text-gold-light sm:text-3xl"
            />
          </motion.div>

          {/* personal introduction */}
          <motion.p
            {...fade(T.body)}
            className="mt-6 max-w-xl text-[15px] leading-relaxed text-[#92919A] sm:text-lg"
          >
            {content.subheadline}
          </motion.p>

          {/* CTAs — desktop (in-column, editorial bottom line) */}
          <motion.div
            {...fade(T.body + 0.12)}
            className="mt-10 hidden flex-wrap items-center gap-4 lg:flex"
          >
            {ctaNodes}
          </motion.div>
        </div>

        {/* ── THE ONYX PORTAL — full-width scene on desktop, dedicated
            composition on mobile (name → portal → actions) ── */}
        <div className="relative order-2 mx-auto w-full max-w-[76vw] sm:max-w-[400px] lg:order-none lg:max-w-none">
          <div className="relative mx-auto aspect-square w-full lg:h-[min(46vw,660px)] lg:w-auto">
            {/* The engineered 2D portal ALWAYS renders as the base layer:
                it is the instant-loading centerpiece on mobile/reduced-motion,
                and the zero-blank-canvas fallback beneath the WebGL scene on
                desktop (the canvas fades in over it once the chunk lands). */}
            <motion.div
              {...fade(T.james - 0.3)}
              className="absolute inset-0"
            >
              <PortalFallback profileImage={profileImage} onInspect={handlePortalFound} />
            </motion.div>
            {showPortal3D && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: entered ? 1 : 0 }}
                transition={{ duration: 1.2, delay: on * 0.9, ease: "easeOut" }}
                className="absolute -inset-x-14 -inset-y-10 xl:-inset-x-20"
              >
                <OnyxPortalScene portraitUrl={profileImage} onFound={handlePortalFound} />
              </motion.div>
            )}
          </div>

          {/* keyboard access to the portal easter egg (3D path) */}
          {showPortal3D && (
            <button
              type="button"
              onClick={handlePortalFound}
              className="pointer-events-none absolute inset-0 z-[1] flex items-center justify-center rounded-full border border-transparent opacity-0 transition-opacity duration-200 focus-visible:border-gold/70 focus-visible:opacity-100 focus-visible:shadow-[0_0_50px_-10px_rgba(212,168,87,0.55)] focus-visible:outline-none"
            >
              <span className="sr-only">Inspect the Onyx portal</span>
            </button>
          )}

          {/* micro-caption under the centerpiece */}
          <motion.p
            {...fade(T.cue)}
            className="mt-2 hidden text-center font-mono text-[9px] uppercase tracking-[0.5em] text-muted-foreground/70 lg:block"
          >
            The Onyx Portal — Obsidian Division
          </motion.p>
        </div>

        {/* CTAs — mobile (below the portal, thumb reach) */}
        <motion.div
          {...fade(T.body + 0.12)}
          className="order-3 flex flex-wrap items-center justify-center gap-3.5 pb-4 lg:hidden"
        >
          {ctaNodes}
        </motion.div>
      </div>

      {/* ── scroll indicator — minimal, cinematic ── */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={entered ? { opacity: 1 } : { opacity: 0 }}
        transition={{ duration: 1.0, delay: on * T.cue, ease: "easeOut" }}
        className="absolute bottom-7 left-1/2 z-10 hidden -translate-x-1/2 flex-col items-center gap-3 sm:flex"
      >
        <span className="font-mono text-[9px] tracking-[0.5em] text-muted-foreground">
          SCROLL
        </span>
        <span className="relative h-12 w-px overflow-hidden bg-white/10">
          <span aria-hidden className="jj-scroll-dot absolute left-0 top-0 h-3.5 w-px bg-gold shadow-[0_0_8px_1px_rgba(212,168,87,0.8)]" />
        </span>
      </motion.div>

      {/* ── easter egg reward panel ── */}
      <GemReward
        open={rewardOpen}
        onClose={closeReward}
        fact={currentFact}
        showUnlockNote={justUnlocked}
        totalFacts={GEM_FACTS.length}
        factNumber={factIndex + 1}
      />
    </section>
  );
}
