"use client";
import {
  useRef,
  useLayoutEffect,
  useState,
  useEffectEvent,
  type CSSProperties,
} from "react";
import { animate, useMotionValue, AnimatePresence, motion } from "motion/react";
import { spring, useReducedMotion } from "../../foundation/motion";
import { cadence, units, type MotionTextProps } from "../../foundation/kinetic";
import { useTextWidth } from "../../foundation/use-text-width";
import "../../foundation/tokens.css";
import k from "../../foundation/kinetic.module.css";
import s from "./slot-text.module.css";

export type SlotTextProps = Omit<MotionTextProps, "children"> & {
  value: string | number;
  format?: (value: number) => string;
  align?: "start" | "end";
  direction?: "up" | "down" | "auto";
  turns?: number;
  announce?: boolean;
};
function Reel({
  face,
  time,
  sign,
  turns,
}: {
  face: string;
  time: number;
  sign: number;
  turns: number;
}) {
  const strip = useRef<HTMLSpanElement>(null);
  const current = useRef([face]);
  const y = useMotionValue(0);
  const previousSign = useRef(sign);
  const spin = useEffectEvent(() => {
    const node = strip.current!;
    if (current.current.at(-1) === face) return;
    // Recover the visible face and sub-cell offset, even mid-spin.
    const position = y.get();
    const index = Math.max(
      0,
      Math.min(current.current.length - 1, Math.round(position)),
    );
    const start = current.current[index]!;
    const alphabet = /^\d$/.test(face)
      ? "0123456789"
      : /^[a-z]$/.test(face)
        ? "abcdefghijklmnopqrstuvwxyz"
        : /^[A-Z]$/.test(face)
          ? "ABCDEFGHIJKLMNOPQRSTUVWXYZ"
          : "";
    const from = alphabet.indexOf(start);
    const rotations = Math.floor(Math.min(3, Math.max(0, turns)));
    const steps = (sign * (alphabet.indexOf(face) - from) + 10) % 10;
    const count =
      !rotations || from < 0
        ? 0
        : alphabet.length === 10
          ? rotations * 10 + steps - 1
          : rotations * 5;
    const between = Array.from(
      { length: count },
      (_, i) =>
        alphabet[
          (from + sign * (i + 1) + alphabet.length * 3) % alphabet.length
        ]!,
    );
    const sequence = [start, ...between, face];
    current.current = sequence;
    node.replaceChildren(
      ...sequence.map((glyph, i) => {
        const cell = document.createElement("span");
        cell.textContent = glyph;
        cell.style.transform = "translateY(" + i * sign * 100 + "%)";
        return cell;
      }),
    );
    const paint = (p: number) => {
      node.style.transform = "translateY(" + -p * sign * 100 + "%)";
    };
    node.style.visibility = "visible";
    y.jump((position - index) * previousSign.current * sign);
    previousSign.current = sign;
    paint(y.get());
    const control = animate(y, sequence.length - 1, {
      ...spring(time / 1000, 0),
      restDelta: 0.001,
      onUpdate: paint,
      onComplete: () => {
        // Let normal text paint at rest and retire the temporary strip.
        node.replaceChildren();
        node.style.transform = "";
        current.current = [face];
        y.jump(0);
      },
    });
    return () => control.stop();
  });
  useLayoutEffect(() => spin(), [face]);
  return (
    <span className={s.cell}>
      <span className={s.measure}>{face}</span>
      <span className={s.strip} ref={strip}></span>
    </span>
  );
}

export function SlotText({
  value,
  format,
  align = typeof value === "number" ? "end" : "start",
  direction = "auto",
  turns = 1,
  stagger = 28,
  duration = 420,
  size,
  className,
  announce,
  ...props
}: SlotTextProps) {
  const reduce = useReducedMotion() || duration <= 0;
  const run = useTextWidth();
  const text =
    typeof value === "string"
      ? value
      : format
        ? format(value)
        : value.toLocaleString("en-US");
  const [last, remember] = useState({ value, sign: 1 });
  if (!Object.is(last.value, value))
    remember({
      value,
      sign:
        typeof value === "number" &&
        typeof last.value === "number" &&
        value < last.value
          ? -1
          : 1,
    });
  const sign = direction === "auto" ? last.sign : direction === "up" ? 1 : -1;
  const chars = units(text);
  return (
    <span
      {...props}
      className={[k.text, className].filter(Boolean).join(" ")}
      data-size={size}
    >
      <span className={k.spoken} aria-live={announce ? "polite" : undefined}>
        {text}
      </span>
      <span
        aria-hidden
        className={k.frame}
        style={
          {
            "--time": Math.max(0, Math.min(duration, 300)) + "ms",
          } as CSSProperties
        }
      >
        <span className={k.run} ref={run}>
          {reduce ? (
            text
          ) : (
            <AnimatePresence initial={false} mode="popLayout">
              {chars.map((face, i) => (
                <motion.span
                  className={k.part}
                  key={align === "end" ? chars.length - i : i}
                  layout="position"
                  transition={spring(0.3, 0)}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0, transition: { duration: 0.12 } }}
                >
                  <Reel
                    face={face}
                    sign={sign}
                    turns={turns}
                    time={duration + cadence(i, chars.length, stagger)}
                  />
                </motion.span>
              ))}
            </AnimatePresence>
          )}
        </span>
      </span>
    </span>
  );
}
