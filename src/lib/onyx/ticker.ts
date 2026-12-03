/**
 * THE ONYX TICKER — one coordinated animation lifecycle for the whole site.
 *
 * Every JS-driven frame loop (Lenis smooth scroll, custom cursor, anything
 * else that needs per-frame work) subscribes HERE instead of spawning its
 * own requestAnimationFrame. One loop, ordered subscribers, frame-rate
 * independent delta, automatic shutdown when the last subscriber leaves.
 *
 * The browser already suspends rAF while the tab is hidden, so no explicit
 * visibilitychange wiring is needed here — consumers that drive expensive
 * GPU work (the WebGL portal) gate themselves separately.
 */

export type TickerCallback = (time: number, delta: number) => void;

class OnyxTicker {
  private callbacks = new Set<TickerCallback>();
  private rafId = 0;
  private last = 0;
  private running = false;

  /** Subscribe. Returns an unsubscribe function. */
  add(cb: TickerCallback): () => void {
    this.callbacks.add(cb);
    this.start();
    return () => this.remove(cb);
  }

  remove(cb: TickerCallback): void {
    this.callbacks.delete(cb);
    if (this.callbacks.size === 0) this.stop();
  }

  private start(): void {
    if (this.running || typeof window === "undefined") return;
    this.running = true;
    this.last = performance.now();
    this.rafId = requestAnimationFrame(this.tick);
  }

  private stop(): void {
    this.running = false;
    cancelAnimationFrame(this.rafId);
  }

  private tick = (now: number): void => {
    /* Clamp delta so a backgrounded tab or long frame never causes jumps. */
    const delta = Math.min((now - this.last) / 1000, 0.05);
    this.last = now;
    for (const cb of this.callbacks) {
      try {
        cb(now, delta);
      } catch {
        /* one bad subscriber never kills the loop */
      }
    }
    if (this.callbacks.size > 0) {
      this.rafId = requestAnimationFrame(this.tick);
    } else {
      this.running = false;
    }
  };
}

/** Site-wide singleton. */
export const onyxTicker = new OnyxTicker();
