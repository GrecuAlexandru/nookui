import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import { MinusSignIcon, Tick02Icon } from "@hugeicons/core-free-icons";
import type { ReactNode } from "react";
import { SmoothFace } from "./smooth-face";
import s from "./check-mark.module.css";
// Normalize the stroke once so drawing a check or dash uses the same timeline.
function drawn(icon: IconSvgElement): IconSvgElement {
  return icon.map(
    ([tag, attrs]) => [tag, { ...attrs, pathLength: "1" }] as const,
  );
}
const tick = drawn(Tick02Icon);
const dash = drawn(MinusSignIcon);
export function DrawnTick({
  className,
  indeterminate,
}: {
  className?: string;
  indeterminate?: boolean;
}) {
  return (
    <HugeiconsIcon
      aria-hidden
      className={className}
      size={16}
      strokeWidth={2.6}
      icon={indeterminate ? dash : tick}
    />
  );
}

export type CheckMarkProps = {
  indeterminate?: boolean;
  indicator?: ReactNode;
  shape?: "rounded" | "square" | "circle";
};
export function CheckMark({
  indeterminate,
  indicator,
  shape = "rounded",
}: CheckMarkProps) {
  return (
    <span aria-hidden className={s.box} data-shape={shape}>
      {shape === "circle" ? (
        <svg
          className={s.circle}
          data-face=""
          viewBox="0 0 18 18"
          focusable="false"
        >
          <circle cx="9" cy="9" r="8.5" />
        </svg>
      ) : (
        <SmoothFace radius={shape === "square" ? 2 : "scaled"} />
      )}
      {indicator != null && !indeterminate ? (
        <span className={s.custom}>{indicator}</span>
      ) : (
        <DrawnTick className={s.tick} indeterminate={indeterminate} />
      )}
    </span>
  );
}
