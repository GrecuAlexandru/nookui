"use client";
import type { ReactNode } from "react";
import { useFitWidth } from "./fit-width";
import { SmoothFace } from "./smooth-face";
import s from "./action.module.css";

// Keep the measuring node mounted while its contents change. The outer span
// can reverse its width transition without scaling or wrapping the new glyphs.
export function ActionLabel({
  children,
  phase,
  success,
}: {
  children: ReactNode;
  phase: string;
  success?: boolean;
}) {
  const measure = useFitWidth("content");
  return (
    <span className={s.fit}>
      <span ref={measure}>
        <span key={phase} className={s.phase} data-success={success}>
          {children}
        </span>
      </span>
    </span>
  );
}

export function HoldFill() {
  return (
    <span aria-hidden className={s.progress}>
      <SmoothFace />
    </span>
  );
}
