"use client";
import { type CSSProperties } from "react";
import { AnimatePresence, motion } from "motion/react";
import { spring, useReducedMotion } from "../../foundation/motion";
import {
  cadence,
  identify,
  units,
  type MotionTextProps,
} from "../../foundation/kinetic";
import { useTextWidth } from "../../foundation/use-text-width";
import "../../foundation/tokens.css";
import s from "../../foundation/kinetic.module.css";
export type TextMorphProps = MotionTextProps & {
  unit?: "letter" | "word";
  direction?: "up" | "down" | "fade";
  announce?: boolean;
};
export function TextMorph({
  children,
  size,
  unit = "letter",
  direction = "up",
  duration = 300,
  stagger = 12,
  announce = false,
  className,
  ...props
}: TextMorphProps) {
  const reduce = useReducedMotion() || duration <= 0;
  const run = useTextWidth();
  const glyphs = identify(units(children, unit));
  const distance =
    direction === "fade" ? "0em" : direction === "up" ? ".32em" : "-.32em";
  const travel = spring(Math.max(1, duration) / 1000, 0);
  return (
    <span
      {...props}
      className={[s.text, className].filter(Boolean).join(" ")}
      data-size={size}
    >
      <span className={s.spoken} aria-live={announce ? "polite" : undefined}>
        {children}
      </span>
      <span
        aria-hidden
        className={s.frame}
        style={{ "--time": Math.max(0, duration) + "ms" } as CSSProperties}
      >
        <span ref={run} className={s.run}>
          {reduce ? (
            children
          ) : (
            <AnimatePresence initial={false} mode="popLayout">
              {glyphs.map(({ text, key }, index) => (
                <motion.span
                  key={key}
                  layout="position"
                  className={s.part}
                  initial={{ opacity: 0, y: distance }}
                  animate={{ opacity: 1, y: "0em" }}
                  exit={{
                    opacity: 0,
                    y: -parseFloat(distance) + "em",
                    transition: { duration: Math.min(duration / 2000, 0.14) },
                  }}
                  transition={{
                    layout: travel,
                    default: {
                      ...travel,
                      delay: cadence(index, glyphs.length, stagger, 100) / 1000,
                    },
                  }}
                >
                  {text}
                </motion.span>
              ))}
            </AnimatePresence>
          )}
        </span>
      </span>
    </span>
  );
}
