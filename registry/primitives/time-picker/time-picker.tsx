"use client";
import { IconMorph } from "../../foundation/icon-morph";
import { Feedback } from "../../foundation/feedback";
import "../../foundation/tokens.css";
import s from "../../foundation/date-field.module.css";
import smooth from "../../foundation/smooth.module.css";
import { SmoothFace } from "../../foundation/smooth-face";
import { exitingPicker, type ControlSize } from "../../foundation/field";
import ui from "../../foundation/surface.module.css";
import * as A from "react-aria-components";
import {
  useLayoutEffect,
  useState,
  useRef,
  type ReactNode,
  type Ref,
} from "react";
import {
  getLocalTimeZone,
  today,
  toCalendarDateTime,
  Time,
} from "@internationalized/date";
import { usePortalTheme } from "../../foundation/use-control";
import {
  SelectionMenu,
  SelectionIndicatorMark,
  selectionPanel,
  selectionList,
  selectionRow,
} from "../../foundation/selection-menu";

// Matrix interpolation takes the short path when the minute wraps to zero.
function hand(turn: number) {
  const theta = turn * 2 * Math.PI;
  const a = Math.cos(theta),
    b = Math.sin(theta);
  return { transform: "matrix(" + [a, b, -b, a, 0, 0].join(",") + ")" };
}
function Clock({
  segments,
}: {
  segments: A.DateFieldRenderProps["state"]["segments"];
}) {
  const part = (type: string, fallback: number) => {
    const value = segments.find((v) => v.type === type);
    return value && !value.isPlaceholder ? (value.value ?? fallback) : fallback;
  };
  const minute = part("minute", 10);
  const hour = part("hour", 10);
  return (
    <svg
      data-clock=""
      className={s.clock}
      aria-hidden="true"
      width="16"
      height="16"
      viewBox="0 0 16 16"
      stroke="currentColor"
      fill="none"
      strokeLinecap="round"
      strokeWidth="1.25"
    >
      <circle cx="8" cy="8" r="7" />
      <path style={hand((hour + minute / 60) / 12)} d="M8 8V5" />
      <path style={hand(minute / 60)} d="M8 8V3.5" />
    </svg>
  );
}
export type TimePickerProps = Omit<
  A.TimeFieldProps<A.TimeValue>,
  | "children"
  | "isDisabled"
  | "isReadOnly"
  | "isRequired"
  | "isInvalid"
  | "className"
> & {
  ref?: Ref<HTMLDivElement>;
  className?: string;
  size?: ControlSize;
  label: string;
  error?: ReactNode;
  description?: ReactNode;
  disabled?: boolean;
  required?: boolean;
  readOnly?: boolean;
  placement?: A.PopoverProps["placement"];
  theme?: "light" | "dark";
  placeholder?: string;
  minuteStep?: 1 | 5 | 10 | 15 | 20 | 30 | 60;
  variant?: "outline" | "soft" | "ghost" | "surface" | "underlined";
};
export function TimePicker({
  size = "md",
  className,
  label,
  minuteStep = 15,
  placeholder = "Select a time",
  placement = "bottom start",
  theme,
  variant = "outline",
  error,
  description,
  required,
  disabled,
  readOnly,
  ...props
}: TimePickerProps) {
  const [parent, attach] = usePortalTheme();
  const [open, setOpen] = useState(false);
  const group = useRef<HTMLDivElement>(null);
  const expanded = open && !disabled && !readOnly;
  return (
    <A.TimeField
      {...props}
      isRequired={required}
      isInvalid={!!error}
      isDisabled={disabled}
      isReadOnly={readOnly}
      data-size={size}
      className={[ui.stack, className].filter(Boolean).join(" ")}
    >
      {({ state }) => {
        const summary = state.value
          ? state.dateFormatter.format(state.dateValue)
          : placeholder;
        return (
          <>
            <A.Label>
              <span ref={attach}>{label}</span>
            </A.Label>
            <A.Group
              ref={group}
              className={ui.field + " " + s.group}
              data-variant={variant}
            >
              <SmoothFace />
              <div className={s.editor}>
                <A.DateInput className={s.segments}>
                  {(segment) => (
                    <A.DateSegment
                      className={s.segment + " " + smooth.clip}
                      segment={segment}
                    />
                  )}
                </A.DateInput>
              </div>
              <A.Button
                className={s.trigger}
                aria-haspopup="dialog"
                aria-expanded={expanded}
                aria-label={label + ", " + summary}
                isDisabled={disabled || readOnly}
                onPress={() => setOpen(!expanded)}
                onKeyDown={(event) => {
                  if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                    event.preventDefault();
                    setOpen(true);
                  }
                }}
              >
                <SmoothFace radius={8} />
                <Clock segments={state.segments} />
                <span
                  className={s.value}
                  data-empty={!state.value}
                  key={state.value?.toString() ?? "empty"}
                >
                  {summary}
                </span>
                <IconMorph
                  name="chevron"
                  active={expanded}
                  size={15}
                  strokeWidth={1.65}
                />
              </A.Button>
            </A.Group>
            <A.Popover
              triggerRef={group}
              isOpen={expanded}
              onOpenChange={setOpen}
              placement={placement}
              offset={6}
              data-nook-theme={theme ?? parent}
              className={selectionPanel}
            >
              {({ isExiting }) => (
                <div {...(isExiting ? exitingPicker : {})}>
                  <A.Dialog
                    aria-label={label}
                    data-size={size}
                    className={ui.stack + " " + s.timeDialog}
                  >
                    <TimeSlots
                      label={label}
                      state={state}
                      step={state.granularity === "hour" ? 60 : minuteStep}
                      min={props.minValue}
                      max={props.maxValue}
                      hourCycle={props.hourCycle}
                      close={() => setOpen(false)}
                    />
                  </A.Dialog>
                </div>
              )}
            </A.Popover>
            <Feedback error={error}>
              {error ? (
                <A.FieldError className={ui.error}>
                  <span role="alert">{error}</span>
                </A.FieldError>
              ) : (
                description && (
                  <A.Text slot="description" className={ui.hint}>
                    {description}
                  </A.Text>
                )
              )}
            </Feedback>
          </>
        );
      }}
    </A.TimeField>
  );
}

const minutes = (t: A.TimeValue) =>
  t.hour * 60 + t.minute + t.second / 60 + t.millisecond / 60000;
function TimeSlots({
  state,
  label,
  step,
  min,
  max,
  hourCycle,
  close,
}: {
  state: A.DateFieldRenderProps["state"];
  label: string;
  step: number;
  min?: A.TimeValue | null;
  max?: A.TimeValue | null;
  hourCycle?: 12 | 24;
  close: () => void;
}) {
  const { locale } = A.useLocale();
  const list = useRef<HTMLDivElement>(null);
  // Only center on entry. Later keyboard moves and scrolling belong to the listbox.
  useLayoutEffect(() => {
    const node = list.current;
    if (!node) return;
    const frame = requestAnimationFrame(() => {
      const row =
        node.querySelector<HTMLElement>('[aria-selected="true"]') ??
        node.querySelector<HTMLElement>("[data-morning]") ??
        node.querySelector<HTMLElement>('[role="option"]');
      if (!row) return;
      row.focus({ preventScroll: true });
      node.scrollTop =
        row.offsetTop - (node.clientHeight - row.offsetHeight) / 2;
    });
    return () => cancelAnimationFrame(frame);
  }, []);
  const current = state.value && "hour" in state.value ? state.value : null;
  const selected = current ? minutes(current) : null;
  const formatter = new Intl.DateTimeFormat(locale, {
    hour: "numeric",
    minute: state.granularity === "hour" ? undefined : "2-digit",
    second: state.granularity === "second" ? "2-digit" : undefined,
    hourCycle: hourCycle === 24 ? "h23" : hourCycle === 12 ? "h12" : undefined,
    timeZone: "UTC",
  });
  const start = min ? minutes(min) : 0,
    end = max ? minutes(max) : 1440;
  const choices = Array.from(
    { length: Math.ceil(1440 / step) },
    (_, i) => i * step,
  ).filter((m) => m >= start && m <= end);
  if (
    selected !== null &&
    selected >= start &&
    selected <= end &&
    !choices.includes(selected)
  ) {
    choices.push(selected);
    choices.sort((a, b) => a - b);
  }
  const entries = choices.map((id) => ({
    id,
    text: formatter.format(new Date(Math.round(id * 60000))),
  }));
  function select(id: A.Key) {
    if (id !== selected) {
      const time = new Time(Math.floor(Number(id) / 60), Number(id) % 60);
      state.setValue(
        current
          ? current.set(time)
          : toCalendarDateTime(today(getLocalTimeZone()), time),
      );
    }
    close();
  }
  return (
    <SelectionMenu>
      <A.ListBox
        data-nook-scroll=""
        ref={list}
        className={selectionList + " " + s.slots}
        aria-label={label}
        items={entries}
        autoFocus
        selectionMode="single"
        selectedKeys={selected === null ? [] : [selected]}
        escapeKeyBehavior="none"
        onSelectionChange={(keys) => {
          if (keys === "all") return;
          const [id] = keys;
          if (id === undefined) close();
          else select(id);
        }}
        renderEmptyState={() => (
          <span className={s.noTimes}>No times available</span>
        )}
      >
        {({ id, text }) => (
          <A.ListBoxItem
            data-morning={id === 9 * 60 || undefined}
            className={selectionRow + " " + s.slot}
            textValue={text}
            id={id}
          >
            {text}
            <SelectionIndicatorMark />
          </A.ListBoxItem>
        )}
      </A.ListBox>
    </SelectionMenu>
  );
}
