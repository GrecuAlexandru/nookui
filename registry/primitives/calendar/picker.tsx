"use client";
import { IconMorph } from "../../foundation/icon-morph";
import { HugeiconsIcon } from "@hugeicons/react";
import { Calendar03Icon } from "@hugeicons/core-free-icons";

import { today, toCalendar } from "@internationalized/date";
import { useContext } from "react";
import * as A from "react-aria-components";
import ui from "../../foundation/surface.module.css";
import s from "../../foundation/date-field.module.css";
import smooth from "../../foundation/smooth.module.css";
import { SmoothFace } from "../../foundation/smooth-face";

function EditableDate({ slot }: { slot?: "start" | "end" }) {
  return (
    <A.DateInput slot={slot} className={s.segments}>
      {(segment) => (
        <A.DateSegment
          className={s.segment + " " + smooth.clip}
          segment={segment}
        />
      )}
    </A.DateInput>
  );
}

export function PickerField({
  range,
  variant,
  placeholder,
  readOnly,
}: {
  range: boolean;
  variant: string;
  placeholder?: string;
  readOnly?: boolean;
}) {
  const { locale } = A.useLocale();
  const single = useContext(A.DatePickerStateContext);
  const pair = useContext(A.DateRangePickerStateContext);
  const format = { year: "numeric", month: "short", day: "numeric" } as const;
  const dates = pair?.value;
  let value = single?.formatValue(locale, format);
  if (pair && dates?.start && dates.end) {
    if ("hour" in dates.start || "hour" in dates.end) {
      const both = pair.formatValue(locale, format);
      value = (both && both.start + " – " + both.end) || "";
    } else {
      value = new Intl.DateTimeFormat(locale, {
        ...format,
        timeZone: "UTC",
        calendar: dates.start.calendar.identifier,
      }).formatRange(dates.start.toDate("UTC"), dates.end.toDate("UTC"));
    }
  }
  return (
    <A.Group className={ui.field + " " + s.group} data-variant={variant}>
      <SmoothFace />
      <div className={s.editor}>
        <EditableDate slot={range ? "start" : undefined} />
        {range && (
          <>
            <span aria-hidden>–</span>
            <EditableDate slot="end" />
          </>
        )}
      </div>
      <A.Button
        isDisabled={readOnly || undefined}
        className={s.trigger}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            (pair ?? single)?.setOpen(true);
          }
        }}
      >
        <SmoothFace radius={8} />
        <HugeiconsIcon
          icon={Calendar03Icon}
          size={17}
          strokeWidth={1.6}
          aria-hidden
          className={s.icon}
        />
        <span className={s.value} data-empty={!value} key={value || "empty"}>
          {value || placeholder || (range ? "Select dates" : "Select a date")}
        </span>
        <IconMorph
          name="chevron"
          active={false}
          size={15}
          data-disclosure=""
          strokeWidth={1.65}
        />
      </A.Button>
    </A.Group>
  );
}

export function DateShortcuts() {
  const single = useContext(A.CalendarStateContext);
  const pair = useContext(A.RangeCalendarStateContext);
  const state = pair ?? single;
  const date = useContext(A.DatePickerStateContext);
  const range = useContext(A.DateRangePickerStateContext);
  const { locale } = A.useLocale();
  if (!state) return null;
  if (pair?.anchorDate) {
    const { start, end } = pair.highlightedRange ?? {
      start: pair.anchorDate,
      end: pair.anchorDate,
    };
    const count = Math.abs(end.compare(start)) + 1;
    const caption = new Intl.DateTimeFormat(locale, {
      timeZone: "UTC",
      calendar: start.calendar.identifier,
      month: "short",
      day: "numeric",
    }).formatRange(start.toDate("UTC"), end.toDate("UTC"));
    return (
      <div className={s.shortcuts}>
        <div className={s.preview}>
          <span>{caption}</span>
          <span key={count}>
            {count === 1
              ? "Choose end date"
              : new Intl.NumberFormat(locale, {
                  style: "unit",
                  unit: "day",
                  unitDisplay: "long",
                }).format(count)}
          </span>
        </div>
      </div>
    );
  }
  const base = toCalendar(today(state.timeZone), state.focusedDate.calendar);
  // Shortcuts can cross months. isCellDisabled also excludes dates off the current page.
  const blocked = (day: typeof base) =>
    state.isDisabled || state.isInvalid(day) || state.isCellUnavailable(day);
  const choices: Record<string, number> = range
    ? { Today: 0, "Last 7 days": -6, "Last 30 days": -29 }
    : { Today: 0, Tomorrow: 1, "In a week": 7 };
  return (
    <div className={s.shortcuts}>
      {Object.entries(choices).map(([label, days]) => {
        const start = base.add({ days });
        const disabled =
          state.isReadOnly ||
          (range
            ? Array.from({ length: 1 - days }, (_, i) =>
                start.add({ days: i }),
              ).some(blocked)
            : blocked(start));
        return (
          <button
            type="button"
            className={ui.action}
            key={label}
            disabled={disabled}
            onClick={() => {
              if (range) {
                pair?.setAnchorDate(null);
                pair?.setValue({ start, end: base });
                pair?.setFocusedDate(base);
              } else date?.setDateValue(start);
            }}
          >
            <SmoothFace radius={7} />
            {label}
          </button>
        );
      })}
    </div>
  );
}
