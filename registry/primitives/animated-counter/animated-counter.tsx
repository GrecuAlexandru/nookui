"use client";
import {
  useState,
  useLayoutEffect,
  useRef,
  useMemo,
  type ComponentPropsWithRef,
} from "react";
import {
  AnimatePresence,
  animate,
  motion,
  useInView,
  useMotionValue,
} from "motion/react";
import "../../foundation/tokens.css";
import type { ControlSize } from "../../foundation/field";
import { presets, useReducedMotion } from "../../foundation/motion";
import s from "./animated-counter.module.css";

export type AnimatedCounterProps = Omit<
  ComponentPropsWithRef<"span">,
  "children" | "prefix"
> & {
  value: number;
  size?: ControlSize;
  label?: string;
  animateOnView?: boolean;
  prefix?: string;
  suffix?: string;
  locale?: string;
  formatOptions?: Intl.NumberFormatOptions;
  variant?: "roll" | "fade" | "static";
};

// Anchor the integer keys at the decimal point. Adding a group separator
// should leave the unchanged units and fractional digits in their own slots.
function columns(parts: Intl.NumberFormatPart[]) {
  let place = parts.reduce(
    (sum, p) => (p.type === "integer" ? sum + Array.from(p.value).length : sum),
    0,
  );
  return parts.flatMap(({ type, value }, i) => {
    if (type === "integer" || type === "fraction")
      return Array.from(value, (text, j) => ({
        key: type === "integer" ? "units" + --place : "fraction" + j,
        text,
        digit: true,
      }));
    return [
      {
        key: type === "group" ? "group" + place : type + i,
        text: value,
        digit: false,
      },
    ];
  });
}

const wrap = (n: number) => ((n % 10) + 10) % 10;

// Only the three faces crossing the viewport need painting. The position
// stays fractional between updates, even if a drag reverses mid-turn.
function Reel({
  digit,
  alphabet,
  direction,
  reveal,
  running,
}: {
  digit: string;
  alphabet: string[];
  direction: number;
  reveal: boolean;
  running: boolean;
}) {
  const strip = useRef<HTMLSpanElement>(null);
  const index = alphabet.indexOf(digit);
  const position = useMotionValue(reveal ? 0 : index);
  const target = useRef(position.get());
  useLayoutEffect(() => {
    const el = strip.current!;
    function paint(p: number) {
      const center = Math.round(p);
      const face = alphabet[wrap(center)]!;
      if (el.dataset.face !== face) {
        el.dataset.face = face;
        el.firstElementChild!.setAttribute(
          "data-before",
          alphabet[wrap(center - 1)]!,
        );
        el.dataset.after = alphabet[wrap(center + 1)];
      }
      el.style.transform = "translate3d(0," + (center - p) * 100 + "%,0)";
    }
    paint(position.get());
    if (!running) return;
    const steps = direction * wrap((index - target.current) * direction);
    target.current += steps;
    // Bound the travel when pointer events arrive faster than a turn can finish.
    const distance = target.current - position.get();
    if (Math.abs(distance) > 10) target.current -= Math.sign(distance) * 10;
    const animation = animate(position, target.current, {
      ...presets.resize,
      stiffness: 410,
      damping: 40,
      restDelta: 0.002,
      restSpeed: 0.05,
      onUpdate: paint,
    });
    return () => animation.stop();
  }, [alphabet, direction, index, position, running]);
  return (
    <span className={s.slot}>
      <span className={s.sizer}>{digit}</span>
      <span ref={strip} className={s.strip}>
        <span />
      </span>
    </span>
  );
}
export function AnimatedCounter({
  value,
  size = "md",
  label,
  animateOnView = true,
  prefix = "",
  suffix = "",
  locale = "en-US",
  formatOptions,
  variant = "roll",
  className,
  ...props
}: AnimatedCounterProps) {
  const reduced = useReducedMotion();
  const [last, remember] = useState({ value, direction: 1 });
  if (!Object.is(value, last.value))
    remember({ value, direction: value < last.value ? -1 : 1 });

  const view = useRef<HTMLElement>(null);
  const visible = useInView(view, { once: true });
  const formatter = useMemo(
    () => new Intl.NumberFormat(locale, formatOptions),
    [locale, formatOptions],
  );
  const numberingSystem = formatter.resolvedOptions().numberingSystem;
  const alphabet = useMemo(() => {
    const digits = new Intl.NumberFormat(locale, {
      numberingSystem,
      useGrouping: false,
    });
    return Array.from({ length: 10 }, (_, i) => digits.format(i));
  }, [locale, numberingSystem]);
  const text = formatter.format(value);
  return (
    <span
      {...props}
      className={[s.root, className].filter(Boolean).join(" ")}
      data-size={size}
    >
      {label && <span className={s.label}>{label}</span>}
      <span className={s.readable}>
        {prefix}
        {text}
        {suffix}
      </span>
      <bdi ref={view} className={s.value} aria-hidden="true">
        {prefix}
        {reduced || variant === "static" ? (
          text
        ) : variant === "fade" ? (
          <span key={text} className={s.fade}>
            {text}
          </span>
        ) : (
          <AnimatePresence initial={false}>
            {columns(formatter.formatToParts(value)).map(
              ({ key, text, digit }) => (
                <motion.span
                  key={key}
                  className={s.column}
                  initial={{ width: 0, opacity: 0 }}
                  animate={{ width: "auto", opacity: 1 }}
                  exit={{ width: 0, opacity: 0 }}
                  transition={{ ...presets.enter, duration: 0.18 }}
                >
                  {digit && alphabet.includes(text) ? (
                    <Reel
                      digit={text}
                      alphabet={alphabet}
                      direction={last.direction}
                      reveal={animateOnView && !visible}
                      running={!animateOnView || visible}
                    />
                  ) : (
                    text
                  )}
                </motion.span>
              ),
            )}
          </AnimatePresence>
        )}
        {suffix}
      </bdi>
    </span>
  );
}
