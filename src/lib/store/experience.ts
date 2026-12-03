"use client";

import { create } from "zustand";

const ENTERED_KEY = "jj-onyx-entered";
const MUTED_KEY = "jj-onyx-muted";

/**
 * Experience store.
 *
 * v6 brand ruling: the session accent themes ("mint" / "prism") are
 * retired — JJ ONYX speaks obsidian black + champagne gold + ivory only.
 * The store keeps the preloader gate, the ambient-audio mute and the gem
 * easter egg (chime + facts + tracking), minus the accent machinery that
 * recolored the whole site green.
 */
interface ExperienceState {
  /** Set when the visitor presses "ENTER EXPERIENCE" (or has already done so this session) */
  entered: boolean;
  muted: boolean;
  /** null = unknown, true = ambient track loaded, false = track missing/failed */
  audioAvailable: boolean | null;
  /** True once the gem easter egg has been found this session */
  gemUnlocked: boolean;
  setEntered: (v: boolean) => void;
  setMuted: (v: boolean) => void;
  setAudioAvailable: (v: boolean) => void;
  /** Called by the gem easter egg */
  unlockGem: () => void;
  /** Read sessionStorage once on the client (call from a provider effect) */
  hydrate: () => void;
}

export const useExperience = create<ExperienceState>((set) => ({
  entered: false,
  muted: false,
  audioAvailable: null,
  gemUnlocked: false,
  setEntered: (v) => {
    if (typeof window !== "undefined") {
      if (v) sessionStorage.setItem(ENTERED_KEY, "1");
      else sessionStorage.removeItem(ENTERED_KEY);
    }
    set({ entered: v });
  },
  setMuted: (v) => {
    if (typeof window !== "undefined") sessionStorage.setItem(MUTED_KEY, v ? "1" : "0");
    set({ muted: v });
  },
  setAudioAvailable: (v) => set({ audioAvailable: v }),
  unlockGem: () => {
    if (typeof window !== "undefined") sessionStorage.setItem("jj-onyx-gem-found", "1");
    set({ gemUnlocked: true });
  },
  hydrate: () => {
    if (typeof window === "undefined") return;
    set({
      entered: sessionStorage.getItem(ENTERED_KEY) === "1",
      muted: sessionStorage.getItem(MUTED_KEY) === "1",
      gemUnlocked: sessionStorage.getItem("jj-onyx-gem-found") === "1",
    });
  },
}));
