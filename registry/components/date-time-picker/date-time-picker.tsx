"use client";
import { IconMorph } from "../../primitives/icon-morph/icon-morph";
import {
  useState,
  useId,
  type ComponentPropsWithRef,
  type ReactNode,
} from "react";
import {
  Dialog,
  DialogTrigger,
  Popover,
  Button as Trigger,
  useLocale,
  type PopoverProps,
} from "react-aria-components";
import {
  Time,
  type CalendarDateTime,
  type CalendarDate,
  toCalendarDate,
  toTime,
} from "@internationalized/date";
import { HugeiconsIcon } from "@hugeicons/react";
import { Calendar03Icon } from "@hugeicons/core-free-icons";
import "../../foundation/tokens.css";
import { Feedback } from "../../foundation/feedback";
import { SmoothFace } from "../../foundation/smooth-face";
import { useControl, usePortalTheme } from "../../foundation/use-control";
import { Calendar } from "../../primitives/calendar/calendar";
import {
  TimePicker,
  type TimePickerProps,
} from "../../primitives/time-picker/time-picker";
import { Button } from "../../primitives/button/button";
import ui from "../../foundation/surface.module.css";
import overlay from "../../foundation/overlay.module.css";
import s from "./date-time-picker.module.css";
import { combineDateTime, timeBounds } from "./model";

export type DateTimePickerProps = Omit<
  ComponentPropsWithRef<"div">,
  "children" | "defaultValue" | "onChange"
> & {
  label: string;
  name?: string;
  placeholder?: string;
  size?: TimePickerProps["size"];
  variant?: TimePickerProps["variant"];
  minuteStep?: TimePickerProps["minuteStep"];
  hourCycle?: 12 | 24;
  granularity?: "minute" | "second";
  defaultTime?: Time;
  value?: CalendarDateTime | null;
  defaultValue?: CalendarDateTime | null;
  onChange?: (value: CalendarDateTime | null) => void;
  minValue?: CalendarDateTime;
  maxValue?: CalendarDateTime;
  isDateUnavailable?: (date: CalendarDate) => boolean;
  clearable?: boolean;
  readOnly?: boolean;
  disabled?: boolean;
  description?: ReactNode;
  error?: ReactNode;
  placement?: PopoverProps["placement"];
  theme?: "light" | "dark";
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
};
export function DateTimePicker({
  value,
  defaultValue = null,
  onChange,
  ref,
  label,
  name,
  className,
  minuteStep,
  hourCycle,
  granularity = "minute",
  defaultTime = new Time(9),
  size = "md",
  variant = "outline",
  placeholder = "Choose date and time",
  minValue,
  maxValue,
  isDateUnavailable,
  clearable,
  disabled,
  readOnly,
  error,
  description,
  placement = "bottom start",
  theme,
  open,
  defaultOpen = false,
  onOpenChange,
  ...props
}: DateTimePickerProps) {
  const [selected, set, root] = useControl(value, defaultValue, ref);
  const [local, setOpen] = useState(defaultOpen);
  const [parent, attach] = usePortalTheme();
  const { locale } = useLocale();
  const uid = useId(),
    hint = error || description;
  const summary = selected
    ? new Intl.DateTimeFormat(locale, {
        dateStyle: "medium",
        timeStyle: granularity === "second" ? "medium" : "short",
        hourCycle:
          hourCycle === 24 ? "h23" : hourCycle === 12 ? "h12" : undefined,
        timeZone: "UTC",
      }).format(selected.toDate("UTC"))
    : placeholder;
  function toggle(next: boolean) {
    setOpen(next);
    onOpenChange?.(next);
  }
  return (
    <div
      {...props}
      ref={root}
      className={[ui.stack, s.frame, className].filter(Boolean).join(" ")}
      data-size={size}
      data-invalid={!!error}
      data-disabled={disabled}
    >
      <span id={uid} ref={attach}>
        {label}
      </span>
      <DialogTrigger
        isOpen={!disabled && !readOnly && (open ?? local)}
        onOpenChange={toggle}
      >
        <Trigger
          aria-labelledby={uid + " " + uid + "-value"}
          aria-describedby={hint ? uid + "-hint" : undefined}
          aria-invalid={!!error}
          className={ui.field + " " + s.trigger}
          data-variant={variant}
          isDisabled={disabled || readOnly}
        >
          <SmoothFace />
          <HugeiconsIcon icon={Calendar03Icon} size={16} aria-hidden />
          <span id={uid + "-value"} data-empty={!selected} key={summary}>
            {summary}
          </span>
          <IconMorph
            name="chevron"
            active={!disabled && !readOnly && (open ?? local)}
            size={16}
          />
        </Trigger>
        <Popover
          offset={6}
          placement={placement}
          className={overlay.panel + " " + s.panel}
          data-size={size}
          data-nook-theme={theme ?? parent}
        >
          <SmoothFace />
          <Dialog data-nook-scroll="" aria-label={label} className={s.dialog}>
            {({ close }) => (
              <Draft
                label={label}
                selected={selected}
                size={size}
                minuteStep={minuteStep}
                hourCycle={hourCycle}
                granularity={granularity}
                minValue={minValue}
                maxValue={maxValue}
                isDateUnavailable={isDateUnavailable}
                defaultTime={defaultTime}
                cancel={close}
                clearable={clearable}
                commit={(next) => {
                  set(next);
                  onChange?.(next);
                  close();
                }}
              />
            )}
          </Dialog>
        </Popover>
      </DialogTrigger>
      {name && (
        <input
          type="hidden"
          name={name}
          disabled={disabled}
          value={selected?.toString() ?? ""}
        />
      )}
      <Feedback error={error}>
        {hint && (
          <span
            className={error ? ui.error : ui.hint}
            role={error ? "alert" : undefined}
            id={uid + "-hint"}
          >
            {hint}
          </span>
        )}
      </Feedback>
    </div>
  );
}
type DraftProps = Pick<
  DateTimePickerProps,
  | "label"
  | "minValue"
  | "maxValue"
  | "isDateUnavailable"
  | "minuteStep"
  | "hourCycle"
  | "granularity"
  | "clearable"
  | "size"
> & {
  defaultTime: Time;
  selected: CalendarDateTime | null;
  cancel: () => void;
  commit: (value: CalendarDateTime | null) => void;
};
function Draft({
  label,
  minValue,
  maxValue,
  isDateUnavailable,
  selected,
  defaultTime,
  size,
  minuteStep,
  hourCycle,
  granularity,
  clearable,
  cancel,
  commit,
}: DraftProps) {
  const [date, setDate] = useState(selected ? toCalendarDate(selected) : null);
  const [time, setTime] = useState<Time | null>(
    selected ? toTime(selected) : defaultTime,
  );
  const result = combineDateTime(date, time, minValue, maxValue);
  const unavailable = !!(date && isDateUnavailable?.(date));
  return (
    <>
      <Calendar
        label={label}
        variant="plain"
        className={s.calendar}
        size={size}
        value={date}
        minValue={minValue && toCalendarDate(minValue)}
        maxValue={maxValue && toCalendarDate(maxValue)}
        isDateUnavailable={
          isDateUnavailable &&
          ((date) => isDateUnavailable(toCalendarDate(date)))
        }
        onChange={(d) => setDate(toCalendarDate(d))}
      />
      <TimePicker
        label="Time"
        size={size}
        minuteStep={minuteStep}
        hourCycle={hourCycle}
        granularity={granularity}
        {...timeBounds(date, minValue, maxValue)}
        value={time}
        onChange={(t) =>
          setTime(
            t ? new Time(t.hour, t.minute, t.second, t.millisecond) : null,
          )
        }
        error={
          unavailable
            ? "Date unavailable"
            : date && time && !result
              ? "Choose a time in range"
              : undefined
        }
      />
      <div className={s.footer}>
        {clearable && selected && (
          <Button size="sm" variant="ghost" onClick={() => commit(null)}>
            Clear
          </Button>
        )}
        <Button size="sm" variant="secondary" onClick={cancel}>
          Cancel
        </Button>
        <Button
          size="sm"
          disabled={!result || unavailable}
          onClick={() => commit(result)}
        >
          Apply
        </Button>
      </div>
    </>
  );
}
