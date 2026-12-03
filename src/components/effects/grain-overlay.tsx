/**
 * Site-wide film-grain overlay.
 * Keeps the obsidian blacks alive. v6: the grain is STATIC (no animation,
 * no blend mode) — a fullscreen animated grain with mix-blend-mode forced
 * a recomposite of every pixel on every page, every frame. A static tile
 * is cached by the compositor after first paint and costs nothing.
 */
export function GrainOverlay() {
  return <div aria-hidden className="jj-grain" />;
}
