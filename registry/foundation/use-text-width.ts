"use client";
import { useLayoutEffect, useRef } from "react";

// The inner run measures at its own width. Only the frame affects siblings,
// so even a reversal partway through sizing can't squeeze the glyphs.
export function useTextWidth() {
  const track = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const run = track.current;
    const frame = run?.parentElement;
    const outer = frame?.parentElement?.parentElement;
    if (!run || !frame || !outer || typeof ResizeObserver === "undefined")
      return;
    const measure = () => {
      const css = getComputedStyle(outer);
      const bound =
        outer.clientWidth -
        parseFloat(css.paddingLeft) -
        parseFloat(css.paddingRight);
      run.style.maxInlineSize = bound > 0 ? bound + "px" : "";
      frame.style.inlineSize = getComputedStyle(run).width;
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(outer);
    observer.observe(run);
    return () => observer.disconnect();
  }, []);
  return track;
}
