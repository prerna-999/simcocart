import { useEffect, useRef, useState } from "react";
import type { PointerEvent } from "react";

/** A slide show that never wraps. Autoplay ends on the last slide or on any manual action. */
export function useBoundedSlider(count: number, autoPlayMs: number, media: string) {
  const [index, setIndex] = useState(0);
  const [manual, setManual] = useState(false);
  const [paused, setPaused] = useState(false);
  const drag = useRef<{ x: number; time: number; dx: number } | null>(null);
  const last = count - 1;
  const clamp = (i: number) => Math.max(0, Math.min(last, i));
  const goTo = (i: number) => { setManual(true); setIndex(clamp(i)); };

  useEffect(() => {
    if (!autoPlayMs || manual || paused || index >= last) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => {
      // The hidden breakpoint variant and background tabs stay idle.
      if (!document.hidden && window.matchMedia(media).matches) setIndex(i => Math.min(last, i + 1));
    }, autoPlayMs);
    return () => clearInterval(timer);
  }, [autoPlayMs, manual, paused, index, last, media]);

  const end = (e: PointerEvent<HTMLDivElement>, cancelled = false) => {
    const start = drag.current;
    if (!start) return;
    drag.current = null;
    const track = e.currentTarget;
    const far = Math.abs(start.dx) > track.clientWidth * 0.15
      || (Math.abs(start.dx) > 5 && Math.abs(start.dx) / Math.max(1, e.timeStamp - start.time) > 0.4);
    const target = !cancelled && far ? clamp(index - Math.sign(start.dx)) : index;
    track.style.transition = "";
    track.style.transform = `translateX(-${target * 100}%)`;
    setIndex(target);
  };

  const track = {
    style: { transform: `translateX(-${index * 100}%)` },
    onPointerDown: (e: PointerEvent<HTMLDivElement>) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      setManual(true);
      drag.current = { x: e.clientX, time: e.timeStamp, dx: 0 };
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    onPointerMove: (e: PointerEvent<HTMLDivElement>) => {
      if (!drag.current) return;
      const dx = e.clientX - drag.current.x;
      drag.current.dx = dx;
      const atEnd = (index === 0 && dx > 0) || (index === last && dx < 0);
      const shift = atEnd ? Math.max(-40, Math.min(40, dx / 3)) : dx;
      e.currentTarget.style.transition = "none";
      e.currentTarget.style.transform = `translateX(calc(-${index * 100}% + ${shift}px))`;
    },
    onPointerUp: (e: PointerEvent<HTMLDivElement>) => end(e),
    onPointerCancel: (e: PointerEvent<HTMLDivElement>) => end(e, true),
    onDragStart: (e: { preventDefault(): void }) => e.preventDefault(),
  };
  const region = {
    onMouseEnter: () => setPaused(true),
    onMouseLeave: () => setPaused(false),
    onFocus: () => setPaused(true),
    onBlur: () => setPaused(false),
  };
  return { index, goTo, track, region, atStart: index === 0, atEnd: index >= last };
}
