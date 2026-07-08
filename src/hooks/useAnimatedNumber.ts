import { useEffect, useRef, useState } from "react";

const DEFAULT_DURATION_MS = 3000;

// Discrete visual updates across the full duration — not one setState per
// animation frame. ~180 renders over 3s (60fps) reads as busy/flickery;
// ~24 reads as a calm, readable count. requestAnimationFrame still drives
// the loop (for smooth, precise timing), it just only commits a new value
// when the tween has crossed into the next step.
const VISUAL_STEPS = 24;

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

// t in [0, 1] -> eased progress in [0, 1]. Fast at the start, settling
// gently into the target — reads as smooth interpolation rather than a
// mechanical one-by-one count.
function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

// Rounds an in-flight value to a sensible display precision instead of
// showing raw float noise (e.g. "8,223.71384...") — whole-number targets
// (customer counts, units) round to whole numbers; targets with cents/
// decimal precision (currency, percentages) round to 2 decimals. The
// caller's own `format` still does the real formatting (currency symbol,
// commas, % sign) — this just keeps the *input* to that formatter from
// jittering at a precision nobody asked for.
function roundForDisplay(n: number, targetIsInteger: boolean): number {
  return targetIsInteger ? Math.round(n) : Math.round(n * 100) / 100;
}

/**
 * THE single animation engine for every KPI number in the app — every
 * KPI card (Dashboard, Monthly KPI, Company Customers, Company Returns, and
 * any future one) tweens its headline number through this one hook (via
 * `AnimatedNumber`), so duration/easing/frame-update behavior can never
 * drift between cards or pages. Don't reimplement counting logic anywhere
 * else — add an option here instead.
 *
 * Duration and easing are fixed constants, not derived from `value` in any
 * way, so a card showing 209 and a card showing 1,284,500 run the exact
 * same 3000ms easeOutCubic tween — large values never animate faster or
 * slower than small ones.
 *
 * Tweens from the *previous* rendered value to the new one — the first
 * mount tweens from 0 (the initial data load), and if `value` changes
 * later because new data actually arrived (not just an unrelated
 * re-render — React skips the effect entirely when `value` is
 * unchanged), it tweens from wherever the number currently is to the new
 * value, so a data refresh stays smooth instead of snapping.
 *
 * Under prefers-reduced-motion the tween collapses to a single rAF-deferred
 * frame (duration 0) rather than a separate synchronous code path — same
 * effect, same "only setState inside the rAF callback" shape, just
 * instant, so there's one code path for both cases instead of a special
 * case that can drift from it.
 */
export function useAnimatedNumber(
  value: number,
  duration: number = DEFAULT_DURATION_MS
): number {
  const reduced = prefersReducedMotion();
  const effectiveDuration = reduced ? 0 : duration;
  const [display, setDisplay] = useState(() => (reduced ? value : 0));
  // Always the most recently *displayed* value — updated only when a step
  // actually commits (not every frame) so an interrupted tween (value
  // changes again mid-flight) resumes from wherever the number visually
  // is, never jumping backward.
  const fromRef = useRef(display);

  useEffect(() => {
    const from = fromRef.current;
    if (from === value) return;

    const targetIsInteger = Number.isInteger(value);
    const stepMs = effectiveDuration / VISUAL_STEPS;
    const start = performance.now();
    let frame = 0;
    let lastStep = -1;

    function tick(now: number) {
      const elapsed = now - start;
      const progress =
        effectiveDuration <= 0 ? 1 : Math.min(elapsed / effectiveDuration, 1);
      const step =
        effectiveDuration <= 0
          ? VISUAL_STEPS
          : Math.min(Math.floor(elapsed / stepMs), VISUAL_STEPS);

      // Only commit a render when we've crossed into a new visual step (or
      // this is the final frame) — the rAF loop still polls every frame for
      // smooth, accurate timing, it just doesn't setState that often.
      if (step !== lastStep || progress >= 1) {
        lastStep = step;
        const next =
          progress >= 1
            ? value // land exactly on target, no rounding drift
            : roundForDisplay(
                from + (value - from) * easeOutCubic(progress),
                targetIsInteger
              );
        fromRef.current = next;
        setDisplay(next);
      }

      if (progress < 1) {
        frame = requestAnimationFrame(tick);
      }
    }

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, effectiveDuration]);

  return display;
}
