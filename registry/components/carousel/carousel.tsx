"use client";
import { IconMorph } from "../../primitives/icon-morph/icon-morph";
import {
  Children,
  useState,
  useRef,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  type ComponentPropsWithRef,
} from "react";
import { animate, motion, useMotionValue } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowRight01Icon,
  ArrowLeft01Icon,
  ArrowUp01Icon,
  ArrowDown01Icon,
} from "@hugeicons/core-free-icons";
import { Button, InsetButton } from "../../primitives/button/button";
import {
  useValue,
  useSwipe,
  ContentNotice,
  type ContentState,
} from "../../foundation/content";
import { transitionFor, useReducedMotion } from "../../foundation/motion";
import type { ControlSize } from "../../foundation/field";
import ui from "../../foundation/surface.module.css";
import clip from "../../foundation/smooth.module.css";
import s from "./carousel.module.css";
export type CarouselProps = Omit<
  ComponentPropsWithRef<"div">,
  "defaultValue" | "onChange"
> &
  ContentState & {
    label: string;
    value?: number;
    defaultValue?: number;
    onChange?: (index: number) => void;
    size?: ControlSize;
    orientation?: "horizontal" | "vertical";
    loop?: boolean;
    interval?: number;
    autoPlay?: boolean;
    disabled?: boolean;
    indicator?: "dots" | "count" | "none";
    peek?: number;
  };

export function Carousel({
  children,
  label,
  value,
  defaultValue = 0,
  onChange,
  size = "md",
  orientation = "horizontal",
  loop = false,
  interval,
  autoPlay = false,
  disabled,
  indicator = "dots",
  peek = 9,
  loading,
  error,
  onRetry,
  emptyMessage = "No slides",
  className = "",
  ...props
}: CarouselProps) {
  const slides = Children.toArray(children),
    count = slides.length;
  const [index, select] = useValue(value, defaultValue, onChange),
    current = Math.max(0, Math.min(count - 1, index));
  const [running, play] = useState(autoPlay),
    [hover, enter] = useState(false),
    [focus, focusIn] = useState(false);
  const viewport = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion(),
    vertical = orientation === "vertical",
    busy = !!(loading || error || !count);
  const rotate =
    !!interval &&
    running &&
    !hover &&
    !focus &&
    !disabled &&
    !reduced &&
    !busy &&
    count > 1;
  const rtl = () =>
    !vertical &&
    viewport.current &&
    getComputedStyle(viewport.current).direction === "rtl";
  const travel = useMotionValue(0);
  const settle = useRef(0);
  function releaseWheel() {
    window.clearTimeout(settle.current);
    if (travel.get()) animate(travel, 0, transitionFor("toggle", reduced));
  }
  function move(next: number) {
    releaseWheel();
    if (disabled || count < 2) return;
    if (!loop && (next < 0 || next >= count)) return;
    const target = ((next % count) + count) % count;
    if (target !== current) select(target);
  }
  const swipe = useSwipe(
    (dir) => move(current + dir * (rtl() ? 1 : -1)),
    disabled || busy || count < 2,
    vertical,
  );
  const advance = useRef<() => void>(() => {});
  useLayoutEffect(() => {
    advance.current = () => select((current + 1) % count);
  });
  useEffect(() => {
    if (!rotate || swipe.offset) return;
    const timer = setTimeout(
      () => advance.current(),
      Math.max(2000, interval!),
    );
    return () => clearTimeout(timer);
  }, [current, rotate, interval, swipe.offset]);
  const stage =
    vertical || count < 2 ? 100 : 100 - 2 * Math.max(0, Math.min(peek, 25));
  // Keep the continuous wheel distance separate from the selected slide.
  // A trackpad can send many momentum events after the fingers lift.
  const pan = useEffectEvent((event: WheelEvent) => {
    if (
      event.defaultPrevented ||
      event.ctrlKey ||
      event.metaKey ||
      swipe.offset ||
      !viewport.current
    )
      return;
    const delta = event.shiftKey && !event.deltaX ? event.deltaY : event.deltaX;
    if (
      !delta ||
      (!event.shiftKey && Math.abs(delta) <= Math.abs(event.deltaY))
    )
      return;
    const width = (viewport.current.clientWidth * stage) / 100;
    if (!width) return;
    const pixels =
      delta * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? width : 1);
    const sign = rtl() ? -1 : 1;
    const raw = sign * (pixels - travel.get());
    const from = (current + (loop ? 1 : 0)) * width;
    const to = (count - 1 - current + (loop ? 1 : 0)) * width;
    const distance = Math.max(-from, Math.min(to, raw));
    if (!distance && !travel.get()) return;
    event.preventDefault();
    travel.jump(-sign * distance);
    window.clearTimeout(settle.current);
    settle.current = window.setTimeout(() => {
      const shifts =
        Math.abs(distance) < Math.min(42, width * 0.18)
          ? 0
          : Math.sign(distance) *
            Math.max(1, Math.round(Math.abs(distance) / width));
      move(current + shifts);
    }, 120);
  });
  useEffect(() => {
    const node = viewport.current;
    if (!node || disabled || busy || count < 2 || vertical) return;
    const listener = (event: WheelEvent) => pan(event);
    node.addEventListener("wheel", listener, { passive: false });
    return () => {
      node.removeEventListener("wheel", listener);
      window.clearTimeout(settle.current);
      travel.jump(0);
    };
  }, [busy, count, disabled, travel, vertical]);
  const transition = swipe.offset
    ? { duration: 0 }
    : transitionFor("indicator", reduced);
  return (
    <div
      {...props}
      role="region"
      aria-label={label}
      aria-roledescription="carousel"
      aria-busy={loading}
      data-size={size}
      data-axis={orientation}
      className={[ui.box, s.frame, className].join(" ")}
    >
      {busy ? (
        <ContentNotice {...{ loading, error, onRetry, emptyMessage }} />
      ) : (
        <>
          <div
            ref={viewport}
            className={s.window}
            {...swipe.handlers}
            onPointerDown={(event) => {
              releaseWheel();
              swipe.handlers.onPointerDown(event);
            }}
            tabIndex={disabled || count === 1 ? -1 : 0}
            onFocus={() => focusIn(true)}
            onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget)) focusIn(false);
            }}
            onMouseEnter={() => enter(true)}
            onMouseLeave={() => enter(false)}
            onKeyDown={(e) => {
              if (e.currentTarget !== e.target || disabled) return;
              if (e.key === "Home") move(0);
              else if (e.key === "End") move(count - 1);
              else if (
                e.key ===
                (vertical ? "ArrowDown" : rtl() ? "ArrowLeft" : "ArrowRight")
              )
                move(current + 1);
              else if (
                e.key ===
                (vertical ? "ArrowUp" : rtl() ? "ArrowRight" : "ArrowLeft")
              )
                move(current - 1);
              else return;
              e.preventDefault();
            }}
          >
            <motion.div
              animate={
                vertical ? { y: swipe.offset, x: 0 } : { x: swipe.offset, y: 0 }
              }
              transition={transition}
            >
              {/* Keep pointer travel physical and mirror only the slide order. */}
              <motion.div style={{ x: travel }}>
                <div className={s.track}>
                  {slides.map((slide, i) => {
                    const shift = (i - current) * stage;
                    return (
                      <motion.div
                        key={i}
                        role="group"
                        aria-roledescription="slide"
                        aria-label={i + 1 + " of " + count}
                        inert={i !== current}
                        className={s.slide}
                        style={{ width: stage + "%" }}
                        initial={false}
                        animate={{
                          x: vertical ? "0%" : (shift * 100) / stage + "%",
                          y: vertical ? shift + "%" : "0%",
                          opacity: i === current ? 1 : 0.55,
                          scale: i === current || vertical ? 1 : 0.95,
                        }}
                        transition={transitionFor("indicator", reduced)}
                      >
                        <div className={s.face + " " + clip.clip}>{slide}</div>
                      </motion.div>
                    );
                  })}
                </div>
              </motion.div>
            </motion.div>
          </div>
          {count > 1 && (
            <div className={s.controls}>
              <Button
                size={size}
                variant="ghost"
                iconOnly
                disabled={disabled || (!loop && current === 0)}
                aria-label="Previous slide"
                onClick={() => move(current - 1)}
              >
                <HugeiconsIcon
                  icon={vertical ? ArrowUp01Icon : ArrowLeft01Icon}
                  aria-hidden
                />
              </Button>
              <div className={s.dots}>
                {indicator === "dots" && count <= 8 ? (
                  slides.map((_, i) => (
                    <InsetButton
                      radius={6}
                      key={i}
                      aria-label={"Slide " + (i + 1)}
                      disabled={disabled}
                      aria-current={current === i}
                      onClick={() => move(i)}
                    >
                      <span />
                    </InsetButton>
                  ))
                ) : indicator !== "none" ? (
                  <output>
                    {current + 1} / {count}
                  </output>
                ) : null}
              </div>
              <Button
                size={size}
                variant="ghost"
                iconOnly
                disabled={disabled || (!loop && current === count - 1)}
                aria-label="Next slide"
                onClick={() => move(current + 1)}
              >
                <HugeiconsIcon
                  icon={vertical ? ArrowDown01Icon : ArrowRight01Icon}
                  aria-hidden
                />
              </Button>
              {!!interval && !reduced && (
                <Button
                  size={size}
                  variant="ghost"
                  iconOnly
                  disabled={disabled}
                  aria-label={running ? "Pause rotation" : "Start rotation"}
                  onClick={() => play(!running)}
                >
                  <IconMorph name="play" active={running} size="button" />
                </Button>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
