import type { ComponentPropsWithRef } from "react";
import type { ControlSize } from "./field";

export type MotionTextProps = Omit<
  ComponentPropsWithRef<"span">,
  "children"
> & {
  children: string;
  size?: ControlSize;
  /** Durations and inter-part offsets are in milliseconds. */
  duration?: number;
  stagger?: number;
};
export type TextUnit = "letter" | "word" | "line";
const segmenter =
  typeof Intl.Segmenter === "function"
    ? new Intl.Segmenter("en", { granularity: "grapheme" })
    : null;

// Keep combining marks, flags and joined emoji in one cell. Leave connected
// scripts together so isolated inline boxes don't break cursive shaping.
export function units(text: string, unit: TextUnit = "letter") {
  if (unit === "line") return text.split(/(\n)/).filter(Boolean);
  const words = text.split(/(\s+)/u).filter(Boolean);
  if (unit === "word") return words;
  return words.flatMap((word) =>
    /\s|\p{Script=Arabic}|\p{Script=Syriac}/u.test(word)
      ? [word]
      : segmenter
        ? Array.from(segmenter.segment(word), (part) => part.segment)
        : Array.from(word),
  );
}
export function identify(values: string[]) {
  const counts = new Map<string, number>();
  return values.map((text) => {
    const index = counts.get(text) ?? 0;
    counts.set(text, index + 1);
    return { text, key: index + ":" + text };
  });
}
export function cadence(
  index: number,
  count: number,
  stagger: number,
  cap = 180,
) {
  return (
    Math.max(0, index) *
    Math.min(Math.max(0, stagger), cap / Math.max(1, count - 1))
  );
}
