import type { ComponentPropsWithRef } from "react";
import "./tokens.css";
import s from "./slider-overlay.module.css";

// For timelines and illustrated scales that draw their own track and thumb.
// Keep the browser's range semantics, form reset, ref and keyboard handling.
export function SliderOverlay({
  className,
  ...props
}: Omit<ComponentPropsWithRef<"input">, "type" | "children">) {
  return (
    <input
      {...props}
      type="range"
      className={[s.overlay, className].filter(Boolean).join(" ")}
    />
  );
}
