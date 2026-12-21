import { useCallback, useEffect, useRef, useState } from "react";

/** A scroll row that stops at both ends. Touch uses native swipe; the mouse can drag. */
export function useBoundedCarousel<T extends HTMLElement>(itemCount: number) {
  const trackRef = useRef<T>(null);
  const [edges, setEdges] = useState({ canPrev: false, canNext: false });

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    let frame = 0;
    let drag: { x: number; left: number; moved: boolean } | null = null;
    let suppressClick = false;

    const measure = () => {
      frame = 0;
      const max = track.scrollWidth - track.clientWidth;
      const canPrev = track.scrollLeft > 2;
      const canNext = track.scrollLeft < max - 2;
      setEdges(old => old.canPrev === canPrev && old.canNext === canNext ? old : { canPrev, canNext });
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(measure); };
    const down = (e: PointerEvent) => {
      if (e.pointerType === "mouse" && e.button === 0) drag = { x: e.clientX, left: track.scrollLeft, moved: false };
    };
    const move = (e: PointerEvent) => {
      if (!drag) return;
      const dx = e.clientX - drag.x;
      if (!drag.moved && Math.abs(dx) <= 5) return;
      drag.moved = true;
      Object.assign(track.style, { scrollSnapType: "none", cursor: "grabbing", userSelect: "none" });
      track.scrollLeft = drag.left - dx;
    };
    const up = () => {
      if (drag?.moved) {
        suppressClick = true;
        window.setTimeout(() => { suppressClick = false; }, 0);
        Object.assign(track.style, { scrollSnapType: "", cursor: "", userSelect: "" });
      }
      drag = null;
    };
    const click = (e: MouseEvent) => { if (suppressClick) { e.preventDefault(); e.stopPropagation(); } };
    const dragStart = (e: Event) => e.preventDefault();

    track.addEventListener("scroll", schedule, { passive: true });
    track.addEventListener("pointerdown", down);
    track.addEventListener("click", click, true);
    track.addEventListener("dragstart", dragStart);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    const resize = new ResizeObserver(schedule);
    resize.observe(track);
    measure();
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      track.removeEventListener("scroll", schedule);
      track.removeEventListener("pointerdown", down);
      track.removeEventListener("click", click, true);
      track.removeEventListener("dragstart", dragStart);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, [itemCount]);

  const scrollPage = useCallback((dir: 1 | -1) => {
    const track = trackRef.current;
    if (!track) return;
    const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    track.scrollBy({ left: dir * (track.clientWidth - gap), behavior: reduced ? "auto" : "smooth" });
  }, []);

  return { trackRef, scrollPage, ...edges };
}
