"use client";
import { HugeiconsIcon } from "@hugeicons/react";
import { Cancel01Icon, Search01Icon } from "@hugeicons/core-free-icons";
import { useLayoutEffect, useRef, type ReactNode } from "react";
import s from "./feedback.module.css";
import field from "./field.module.css";

// Keep the live message and any aria-describedby target current even as the
// space it occupies opens or closes. Never retain an outgoing alert.
export function Feedback({
  children,
  error,
  gap = 7,
}: {
  children: ReactNode;
  error?: ReactNode;
  gap?: number;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const last = useRef<number | null>(null);
  const motion = useRef<Animation | null>(null);
  const visible = !!children;
  useLayoutEffect(() => {
    const row = ref.current;
    if (!row) return;
    const height = row.firstElementChild?.getBoundingClientRect().height ?? 0;
    const before = last.current;
    last.current = height;
    if (before === null || before === height || !row.animate) return;
    const from =
      motion.current?.playState === "running"
        ? row.getBoundingClientRect().height
        : before;
    motion.current?.cancel();
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const frame = (h: number) => ({
      height: h + "px",
      marginBlockStart: (h ? 0 : -gap) + "px",
    });
    const easing = getComputedStyle(row)
      .getPropertyValue("--nook-smooth")
      .trim();
    motion.current = row.animate([frame(from), frame(height)], {
      duration: height ? 300 : 150,
      easing:
        easing && CSS.supports("animation-timing-function", easing)
          ? easing
          : "ease-out",
    });
  }, [visible, error, gap]);
  return (
    <span
      ref={ref}
      className={s.slot}
      style={{ marginBlockStart: children ? 0 : -gap }}
    >
      {children ? (
        <span
          className={s.copy}
          key={typeof error === "string" ? error : error ? "error" : "hint"}
        >
          {children}
        </span>
      ) : null}
    </span>
  );
}

export function CloseMark({ size = 16 }: { size?: number }) {
  return (
    <HugeiconsIcon
      className={s.close}
      aria-hidden
      focusable="false"
      icon={Cancel01Icon}
      size={size}
      strokeWidth={1.8}
    />
  );
}

// Compose with the native Input and any trailing controls. Keeping the frame
// independent lets the owner supply the field role and keyboard interactions.
export function SearchFrame({
  children,
  filled,
}: {
  children: ReactNode;
  filled: boolean;
}) {
  return (
    <div className={field.search} data-filled={filled}>
      <HugeiconsIcon aria-hidden size={16} icon={Search01Icon} />
      {children}
    </div>
  );
}
