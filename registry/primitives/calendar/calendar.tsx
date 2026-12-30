"use client";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowLeft01Icon, ArrowRight01Icon } from "@hugeicons/core-free-icons";
import "../../foundation/tokens.css";
import s from "./calendar.module.css";
import { SmoothFace } from "../../foundation/smooth-face";
import { type ControlSize } from "../../foundation/field";
import ui from "../../foundation/surface.module.css";
import * as A from "react-aria-components";
import { useContext, useLayoutEffect, useRef, useId, type Ref } from "react";
import { motion } from "motion/react";
import { presets, useReducedMotion } from "../../foundation/motion";

// Keep React Aria's live grid mounted so focus and keyboard navigation survive
// a month change. Only animate the paint of the new weeks and the title.
function useMonthMotion<T extends HTMLElement>(offset = 0) {
  const single = useContext(A.CalendarStateContext);
  const range = useContext(A.RangeCalendarStateContext);
  const state = range ?? single;
  const start = state?.visibleRange.start.add({ months: offset });
  const stamp = start?.calendar.toJulianDay(start) ?? 0;
  const previous = useRef(stamp);
  const ref = useRef<T>(null);
  const reduced = useReducedMotion();
  useLayoutEffect(() => {
    const root = ref.current,
      dir = Math.sign(stamp - previous.current);
    previous.current = stamp;
    if (!dir || !root || reduced) return;
    const sign = root.matches(":dir(rtl)") ? -dir : dir;
    const rows = root.querySelectorAll<HTMLElement>("tbody tr, [data-week],h2");
    const animations = Array.from(rows, (row, index) => {
      const title = row.tagName === "H2";
      return row.animate(
        [
          {
            opacity: 0,
            transform: "translateX(" + sign * (title ? 10 : 22) + "px)",
            filter: "blur(1.5px)",
          },
          { opacity: 1, transform: "translateX(0)", filter: "blur(0px)" },
        ],
        {
          duration: title ? 180 : 230,
          delay: index * 11,
          easing: "cubic-bezier(.18,.82,.26,1)",
          fill: "backwards",
        },
      );
    });
    return () => animations.forEach((a) => a.cancel());
  }, [stamp, reduced]);
  return { state, range, start, ref, reduced };
}
export type CalendarProps = Omit<
  A.CalendarProps<A.DateValue>,
  "children" | "className" | "isDisabled" | "isReadOnly"
> & {
  ref?: Ref<HTMLDivElement>;
  label: string;
  disabled?: boolean;
  readOnly?: boolean;
  size?: ControlSize;
  variant?: "outline" | "plain" | "soft";
  weekdayStyle?: "short" | "narrow";
  className?: string;
};
export function MonthGrid({
  weekdayStyle = "narrow",
  offset = 0,
}: {
  weekdayStyle?: "short" | "narrow";
  offset?: number;
}) {
  const { state, range, start, ref, reduced } =
    useMonthMotion<HTMLDivElement>(offset);
  const id = useId();
  const { locale } = A.useLocale();
  const extra =
    state && start
      ? [4, 5]
          .map((i) => state.getDatesInWeek(i, start))
          .filter((week) => week[0] && week[0].month !== start.month)
      : [];
  return (
    <div
      ref={ref}
      className={s.viewport}
      data-range={!!range}
      data-preview={!!range?.anchorDate}
    >
      <A.CalendarGrid
        weekdayStyle={weekdayStyle}
        offset={{ months: offset }}
        className={s.grid}
      >
        <A.CalendarGridHeader>
          {(day) => <A.CalendarHeaderCell>{day}</A.CalendarHeaderCell>}
        </A.CalendarGridHeader>
        <A.CalendarGridBody>
          {(date) => (
            <A.CalendarCell date={date} className={s.day}>
              {({
                formattedDate,
                isSelected,
                isSelectionStart,
                isSelectionEnd,
                isOutsideMonth,
              }) => (
                <>
                  <SmoothFace radius={8} />
                  {isSelected &&
                    !isOutsideMonth &&
                    (!range || isSelectionStart || isSelectionEnd) && (
                      <motion.span
                        aria-hidden
                        className={s.selection}
                        layoutId={
                          reduced ||
                          (state &&
                            "selectionMode" in state &&
                            state.selectionMode === "multiple")
                            ? undefined
                            : id +
                              start?.toString() +
                              (isSelectionEnd && !isSelectionStart
                                ? "end"
                                : "start")
                        }
                        initial={reduced ? false : { scale: 0.78, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={
                          reduced
                            ? { duration: 0 }
                            : { ...presets.enter, layout: presets.resize }
                        }
                      >
                        <SmoothFace radius={9} />
                      </motion.span>
                    )}
                  <span className={s.number}>{formattedDate}</span>
                </>
              )}
            </A.CalendarCell>
          )}
        </A.CalendarGridBody>
      </A.CalendarGrid>
      {extra.map((week, index) => (
        <div className={s.extra} data-week="" aria-hidden key={index}>
          {week.map((date, i) => (
            <span key={i}>{date?.day.toLocaleString(locale)}</span>
          ))}
        </div>
      ))}
    </div>
  );
}
export function MonthHeader() {
  const { ref } = useMonthMotion<HTMLElement>();
  return (
    <header ref={ref} className={s.header}>
      <A.Heading />
      <A.Button slot="previous" className={ui.action}>
        <SmoothFace radius={7} />
        <HugeiconsIcon
          aria-hidden
          icon={ArrowLeft01Icon}
          size={16}
          strokeWidth={1.65}
        />
      </A.Button>
      <A.Button slot="next" className={ui.action}>
        <SmoothFace radius={7} />
        <HugeiconsIcon
          aria-hidden
          icon={ArrowRight01Icon}
          size={16}
          strokeWidth={1.65}
        />
      </A.Button>
    </header>
  );
}
export function Calendar({
  label,
  size = "md",
  variant = "outline",
  disabled,
  readOnly,
  weekdayStyle,
  className,
  ...props
}: CalendarProps) {
  return (
    <A.Calendar
      {...props}
      isDisabled={disabled}
      isReadOnly={readOnly}
      aria-label={label}
      data-size={size}
      data-variant={variant}
      className={[ui.box, s.calendar, className].filter(Boolean).join(" ")}
    >
      <SmoothFace />
      <MonthHeader />
      <MonthGrid weekdayStyle={weekdayStyle} />
    </A.Calendar>
  );
}
