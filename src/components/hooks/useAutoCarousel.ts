import { useCallback, useEffect, useRef } from "react";

const STEP = 450; // ms per arrow click

/**
 * Endless carousel that moves only when the user swipes, drags or clicks an arrow.
 * The track must render its items three times in a row.
 */
export function useAutoCarousel<T extends HTMLElement>(itemCount: number) {
  const trackRef = useRef<T>(null);
  const stepRef = useRef<(dir: 1 | -1) => void>(() => {});

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let loop = 0; // width of one copy of the items
    let pos = 0; // sub-pixel scroll position
    let frame = 0;
    let suppressClick = false;
    let drag: { x: number; pos: number; moved: boolean } | null = null;
    let tween: { from: number; by: number; start: number } | null = null;

    // Keep the position inside the middle copy; the copies look identical.
    const wrap = (v: number) =>
      loop ? loop + ((((v - loop) % loop) + loop) % loop) : v;
    const write = (v: number) => {
      pos = v;
      track.scrollLeft = v;
    };
    const offset = (i: number) => (track.children[i] as HTMLElement).offsetLeft;

    const measure = () => {
      if (track.children.length <= itemCount) return;
      const width = offset(itemCount) - offset(0);
      if (width === loop) return;
      const progress = loop ? (wrap(pos) - loop) / loop : 0;
      loop = width;
      tween = null;
      write(loop + progress * loop);
    };

    const tick = (now: number) => {
      if (!tween) return;
      const t = Math.min(Math.max((now - tween.start) / STEP, 0), 1);
      const eased = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
      write(wrap(tween.from + tween.by * eased));
      if (t === 1) tween = null;
      else frame = requestAnimationFrame(tick);
    };

    stepRef.current = (dir) => {
      const by = dir * (offset(1) - offset(0));
      if (reduced.matches) write(wrap(pos + by));
      else {
        cancelAnimationFrame(frame);
        tween = { from: pos, by, start: performance.now() };
        frame = requestAnimationFrame(tick);
      }
    };

    // A scroll we did not cause: swipe momentum, trackpad or keyboard.
    const onScroll = () => {
      const x = track.scrollLeft;
      if (Math.abs(x - pos) <= 1.5) return;
      pos = x;
      tween = null;
      const max = track.scrollWidth - track.clientWidth;
      if (x < loop * 0.25 || x > max - loop * 0.25) write(wrap(x));
    };
    const onTouchStart = () => {
      tween = null;
    };
    const onDown = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      tween = null;
      drag = { x: e.clientX, pos, moved: false };
    };
    const onMove = (e: PointerEvent) => {
      if (!drag) return;
      const dx = e.clientX - drag.x;
      if (Math.abs(dx) > 5) drag.moved = true;
      if (drag.moved) write(wrap(drag.pos - dx));
    };
    const onUp = () => {
      if (!drag) return;
      if (drag.moved) {
        suppressClick = true;
        window.setTimeout(() => (suppressClick = false), 0);
      }
      drag = null;
    };
    const onClick = (e: MouseEvent) => {
      if (!suppressClick) return;
      e.preventDefault();
      e.stopPropagation();
    };
    const onDragStart = (e: DragEvent) => e.preventDefault();

    track.addEventListener("scroll", onScroll, { passive: true });
    track.addEventListener("touchstart", onTouchStart, { passive: true });
    track.addEventListener("pointerdown", onDown);
    track.addEventListener("click", onClick, true);
    track.addEventListener("dragstart", onDragStart);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);

    const resize = new ResizeObserver(measure);
    resize.observe(track);
    measure();

    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      track.removeEventListener("scroll", onScroll);
      track.removeEventListener("touchstart", onTouchStart);
                  track.removeEventListener("pointerdown", onDown);
      track.removeEventListener("click", onClick, true);
      track.removeEventListener("dragstart", onDragStart);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
  }, [itemCount]);

  const step = useCallback((dir: 1 | -1) => stepRef.current(dir), []);

  return { trackRef, step };
}
