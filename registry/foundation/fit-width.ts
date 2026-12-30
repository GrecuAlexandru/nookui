"use client";
import { useCallback } from "react";
export type WidthMode = "fill" | "content";

// Observe the unconstrained value, never the animated frame. Padding and
// actions stay in normal flow so only the text width needs measuring.
export function useFitWidth(mode: WidthMode) {
  return useCallback(
    (measure: HTMLSpanElement | null) => {
      if (!measure || mode !== "content") return;
      const frame = measure.parentElement!;
      const resize = () =>
        frame.style.setProperty("--fit", Math.ceil(measure.offsetWidth) + "px");
      resize();
      const observer = new ResizeObserver(resize);
      observer.observe(measure);
      return () => {
        observer.disconnect();
        frame.style.removeProperty("--fit");
      };
    },
    [mode],
  );
}
