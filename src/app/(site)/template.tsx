"use client";

import { motion, useReducedMotion } from "framer-motion";

/**
 * Route transition template — remounts on every navigation, so each page
 * enters with a quick cinematic dip-in (fade + rise) instead of an abrupt
 * jump cut. (Exit is masked by the incoming page's dark backdrop.)
 *
 * v6 performance: the whole-page `filter: blur(8px) → 0` is gone — it
 * forced a full-viewport repaint per frame on every navigation. Opacity
 * and transform only, finished in 0.45s, never blocking navigation.
 */
export default function Template({ children }: { children: React.ReactNode }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className="flex flex-1 flex-col"
      initial={reduce ? { opacity: 0 } : { opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}
