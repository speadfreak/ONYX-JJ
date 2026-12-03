"use client";

import Image from "next/image";
import { motion } from "framer-motion";
import { usePrefersReducedMotion } from "@/lib/hooks";

/**
 * The ONYX PORTAL — 2D edition.
 *
 * A fully CSS/SVG incarnation of the 3D portal for phones, reduced-motion
 * visitors and devices without usable WebGL: engraved concentric rings,
 * counter-rotating orbital rings with gold markers, curved technical
 * inscription, cinematic vignette and a warm gold atmosphere.
 *
 * It is ALSO the easter-egg tap target on those devices — a real control
 * (role=button) that fires the same reward handler as the 3D portal click.
 */
export function PortalFallback({
  profileImage,
  onInspect,
  compact = false,
}: {
  profileImage: string;
  onInspect?: () => void;
  /** compact = phone-size motif (below the typography) */
  compact?: boolean;
}) {
  const reduce = usePrefersReducedMotion();

  return (
    <motion.div
      role={onInspect ? "button" : undefined}
      tabIndex={onInspect ? 0 : undefined}
      aria-label={
        onInspect ? "The Onyx portal — press to inspect" : "The Onyx portal"
      }
      onClick={onInspect}
      onKeyDown={
        onInspect
          ? (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onInspect();
              }
            }
          : undefined
      }
      data-cursor="hover"
      className="group relative mx-auto aspect-square w-full select-none focus-visible:outline-none"
    >
      {/* warm atmosphere behind everything */}
      <div
        aria-hidden
        className="absolute inset-[-24%] rounded-full bg-[radial-gradient(circle,rgba(212,168,87,0.14),rgba(212,168,87,0.05)_45%,transparent_68%)]"
      />
      {/* drifting smoke veils */}
      <div
        aria-hidden
        className="jj-smoke-blob jj-smoke-b absolute left-[-30%] top-[8%] h-[70%] w-[70%] opacity-70"
      />
      <div
        aria-hidden
        className="jj-smoke-blob jj-smoke-c absolute bottom-[-6%] right-[-24%] h-[64%] w-[64%] opacity-60"
      />

      {/* faint topographic orbital guide rings — desktop only; the mobile
          composition sheds secondary geometry */}
      <svg
        aria-hidden
        viewBox="0 0 100 100"
        className={`${reduce ? "absolute inset-[-14%]" : "absolute inset-[-14%] animate-spin-slower"} ${compact ? "hidden sm:block" : ""}`}
        style={{ animationDuration: "140s", opacity: 0.14 }}
      >
        <circle cx="50" cy="50" r="48" fill="none" stroke="#D4A857" strokeWidth="0.2" strokeDasharray="1 3" />
        <circle cx="50" cy="50" r="44" fill="none" stroke="#D4A857" strokeWidth="0.14" strokeDasharray="0.6 5" />
      </svg>

      {/* orbital ring I — tilted, with three glowing markers */}
      <div aria-hidden className="absolute inset-[-9%]" style={{ perspective: "600px" }}>
        <div
          className={`h-full w-full ${reduce ? "" : "animate-spin-slower"}`}
          style={{
            animationDuration: "26s",
            transform: "rotateX(64deg) rotateZ(38deg)",
            transformStyle: "preserve-3d",
          }}
        >
          <div className="absolute inset-0 rounded-full border border-gold/25" />
          <span className="absolute left-1/2 top-0 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-gold-light shadow-[0_0_12px_3px_rgba(233,203,134,0.7)]" />
          <span className="absolute bottom-[6%] left-[12%] h-1 w-1 rounded-full bg-gold/80 shadow-[0_0_10px_2px_rgba(212,168,87,0.6)]" />
        </div>
      </div>

      {/* orbital ring II — counter direction, flatter tilt (skipped on
          compact mobile builds to keep the composition uncluttered) */}
      <div
        aria-hidden
        className={`absolute inset-[-16%] ${compact ? "hidden sm:block" : ""}`}
        style={{ perspective: "600px" }}
      >
        <div
          className={`h-full w-full ${reduce ? "" : "animate-spin-slower"}`}
          style={{
            animationDuration: "38s",
            animationDirection: "reverse",
            transform: "rotateX(72deg) rotateZ(-24deg)",
            transformStyle: "preserve-3d",
          }}
        >
          <div className="absolute inset-0 rounded-full border border-gold/15" />
          <span className="absolute right-[8%] top-[16%] h-1 w-1 rounded-full bg-gold/70 shadow-[0_0_10px_2px_rgba(212,168,87,0.55)]" />
        </div>
      </div>

      {/* curved technical inscription */}
      <svg
        aria-hidden
        viewBox="0 0 100 100"
        className={reduce ? "absolute inset-[-7%]" : "absolute inset-[-7%] animate-spin-slower"}
        style={{ animationDuration: "70s", animationDirection: "reverse" }}
      >
        <defs>
          <path id="jj-portal-circ" d="M50,50 m-46.5,0 a46.5,46.5 0 1,1 93,0 a46.5,46.5 0 1,1 -93,0" />
        </defs>
        <text
          fill="#D4A857"
          fillOpacity="0.5"
          style={{ fontSize: "3.05px", letterSpacing: "0.72px", fontFamily: "ui-monospace, Menlo, monospace" }}
        >
          <textPath href="#jj-portal-circ">
            JJ ONYX ✦ OBSIDIAN DIVISION ✦ ADDIS ABABA ✦ EST. MMXXV ✦
          </textPath>
        </text>
      </svg>

      {/* outer engraved tick bezel */}
      <div
        aria-hidden
        className={`absolute inset-[2.5%] rounded-full ${reduce ? "" : "animate-spin-slower"}`}
        style={{
          animationDuration: "90s",
          background:
            "repeating-conic-gradient(from 0deg, rgba(212,168,87,0.4) 0deg 0.35deg, transparent 0.35deg 6deg)",
          mask: "radial-gradient(circle, transparent 62%, black 63%, black 67%, transparent 68%)",
          WebkitMask:
            "radial-gradient(circle, transparent 62%, black 63%, black 67%, transparent 68%)",
          opacity: 0.55,
        }}
      />

      {/* champagne bezel + portrait */}
      <div
        aria-hidden
        className={reduce ? "absolute inset-[9%]" : "absolute inset-[9%] animate-spin-slower"}
        style={{
          animationDuration: "16s",
          background:
            "conic-gradient(from 210deg, transparent 0%, #D4A857 18%, #e9cb86 26%, transparent 46%, transparent 62%, rgba(212,168,87,0.75) 82%, transparent 96%)",
          padding: "2px",
          borderRadius: "9999px",
          opacity: 0.85,
        }}
      />
      <div className="absolute inset-[9%] overflow-hidden rounded-full border border-gold/25 shadow-[0_0_60px_-12px_rgba(212,168,87,0.45)]">
        <Image
          src={profileImage}
          alt="Portrait of Joseph James inside the Onyx portal"
          fill
          priority
          sizes={compact ? "(max-width: 640px) 72vw, 320px" : "(max-width: 1024px) 80vw, 560px"}
          className="object-cover grayscale-[10%] contrast-[1.05]"
        />
        {/* cinematic vignette — lighter now, the face stays crisp */}
        <div
          aria-hidden
          className="absolute inset-0 bg-[radial-gradient(circle, transparent 52%, rgba(5,6,9,0.4) 88%, rgba(5,6,9,0.72) 100%)]"
        />
        <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-[#050609]/25 via-transparent to-gold/[0.08]" />
        {/* traveling sheen */}
        {!reduce && (
          <div
            aria-hidden
            className="absolute inset-0 overflow-hidden rounded-full"
          >
            <div className="jj-sheen absolute inset-[-50%]" />
          </div>
        )}
      </div>

      {/* north/south/east/west micro markings */}
      {(["top", "bottom", "left", "right"] as const).map((side) => (
        <span
          key={side}
          aria-hidden
          className={`absolute bg-gold/60 ${
            side === "top"
              ? "left-1/2 top-[3.2%] h-2 w-px -translate-x-1/2"
              : side === "bottom"
                ? "bottom-[3.2%] left-1/2 h-2 w-px -translate-x-1/2"
                : side === "left"
                  ? "left-[3.2%] top-1/2 h-px w-2 -translate-y-1/2"
                  : "right-[3.2%] top-1/2 h-px w-2 -translate-y-1/2"
          }`}
        />
      ))}
    </motion.div>
  );
}
