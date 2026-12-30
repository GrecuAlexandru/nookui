"use client";
import {
  useId,
  useState,
  type ComponentPropsWithRef,
  type CSSProperties,
  type KeyboardEvent,
} from "react";
import { Button, InsetButton } from "../../primitives/button/button";
import { useControl } from "../../foundation/use-control";
import type { ControlSize } from "../../foundation/field";
import ui from "../../foundation/surface.module.css";
import "../../foundation/tokens.css";
import {
  days,
  weekdays,
  encodeWeek,
  previewDates,
  type WeekPatternValue,
} from "./model";
import s from "./week-pattern.module.css";
export type { WeekPatternValue } from "./model";
export type WeekPatternProps = Omit<
  ComponentPropsWithRef<"div">,
  "defaultValue" | "onChange" | "children"
> & {
  value?: WeekPatternValue;
  defaultValue?: WeekPatternValue;
  onChange?: (value: WeekPatternValue) => void;
  monday?: string;
  name?: string;
  label?: string;
  size?: ControlSize;
  disabled?: boolean;
  readOnly?: boolean;
};
const empty: WeekPatternValue = { a: [], b: [] };
const calendar = new Intl.DateTimeFormat("en", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});
export function WeekPattern({
  value,
  defaultValue = empty,
  onChange,
  monday,
  name,
  label = "Week pattern",
  size = "md",
  disabled,
  readOnly,
  ref,
  className = "",
  ...props
}: WeekPatternProps) {
  const id = useId();
  const [sweep, setSweep] = useState(false);
  const [focus, remember] = useState(0);
  const [raw, set, node] = useControl(value, defaultValue, ref, {
    onReset: () => {
      remember(0);
      setSweep(false);
    },
  });
  const a = weekdays(raw.a),
    b = weekdays(raw.b);
  const dates = previewDates(monday);
  const blocked = disabled || readOnly;
  const total = a.length + b.length;
  function update(next: WeekPatternValue, bulk = false) {
    if (
      blocked ||
      (encodeWeek(next.a) === encodeWeek(a) &&
        encodeWeek(next.b) === encodeWeek(b))
    )
      return;
    setSweep(bulk);
    set(next);
    onChange?.(next);
  }
  function move(e: KeyboardEvent<HTMLButtonElement>, i: number) {
    if (e.altKey || e.metaKey || e.ctrlKey) return;
    const first = i < 7 ? 0 : 7,
      day = i % 7;
    const step = getComputedStyle(e.currentTarget).direction === "rtl" ? -1 : 1;
    const targets: Record<string, number> = {
      Home: first,
      End: first + 6,
      ArrowLeft: first + ((day + 7 - step) % 7),
      ArrowRight: first + ((day + 7 + step) % 7),
      ArrowUp: day,
      ArrowDown: day + 7,
    };
    if (!Object.hasOwn(targets, e.key)) return;
    e.preventDefault();
    node.current
      ?.querySelectorAll<HTMLButtonElement>("[data-week-day]")
      .item(targets[e.key]!)
      ?.focus();
  }
  function row(week: "a" | "b", list: number[], offset: number) {
    const title = "Week " + week.toUpperCase();
    return (
      <div className={s.row} role="group" aria-labelledby={id + week}>
        <div className={s.heading}>
          <span id={id + week}>{title}</span>
          <span>
            {dates
              ? calendar.formatRange(dates[offset]!, dates[offset + 6]!)
              : list.length + (list.length === 1 ? " day" : " days")}
          </span>
        </div>
        <div className={s.days}>
          {days.map((day, index) => {
            const n = index + 1,
              i = index + offset,
              pressed = list.includes(n);
            const date = dates?.[i];
            return (
              <InsetButton
                radius={9}
                key={day}
                style={
                  sweep
                    ? ({ "--delay": index * 30 + "ms" } as CSSProperties)
                    : undefined
                }
                className={s.day}
                data-week-day=""
                aria-label={title + " " + day}
                aria-describedby={date ? id + "-date-" + i : undefined}
                aria-pressed={pressed}
                aria-disabled={readOnly || undefined}
                disabled={disabled}
                tabIndex={focus === i ? 0 : -1}
                onFocus={() => remember(i)}
                onKeyDown={(e) => move(e, i)}
                onClick={() => {
                  const selected = pressed
                    ? list.filter((d) => d !== n)
                    : weekdays([...list, n]);
                  update({ a, b, [week]: selected });
                }}
              >
                <span>{day.slice(0, 2)}</span>
                {date && (
                  <time
                    id={id + "-date-" + i}
                    dateTime={date.toISOString().slice(0, 10)}
                    aria-label={calendar.format(date)}
                  >
                    {date.getUTCDate()}
                  </time>
                )}
              </InsetButton>
            );
          })}
        </div>
        {name && (
          <input
            type="hidden"
            name={name + "." + week}
            value={encodeWeek(list)}
            disabled={disabled}
          />
        )}
      </div>
    );
  }
  return (
    <div
      {...props}
      className={[ui.stack, s.root, className].join(" ")}
      ref={node}
      role="group"
      aria-label={props["aria-label"] ?? label}
      data-size={size}
    >
      <div className={s.head}>
        <strong>{label}</strong>
        <output>{total} of 14 days</output>
      </div>
      {row("a", a, 0)}
      {row("b", b, 7)}
      <div className={s.actions}>
        <Button
          size="sm"
          variant="outline"
          disabled={blocked}
          onClick={() => update({ a, b: [...a] }, true)}
        >
          Copy A to B
        </Button>
        <Button
          size="sm"
          variant="ghost"
          disabled={blocked}
          onClick={() => update({ a: b, b: a }, true)}
        >
          Swap weeks
        </Button>
        <Button
          size="sm"
          variant="ghost"
          disabled={blocked}
          onClick={() => update({ a: [], b: [] }, true)}
        >
          Clear
        </Button>
      </div>
    </div>
  );
}
