"use client";
import { HugeiconsIcon } from "@hugeicons/react";
import { Moon02Icon } from "@hugeicons/core-free-icons";
import { useRef, type ComponentPropsWithRef } from "react";
import { useControl } from "../../foundation/use-control";
import { TimePicker } from "../../primitives/time-picker/time-picker";
import { Time } from "@internationalized/date";
import type { ControlSize } from "../../foundation/field";
import ui from "../../foundation/surface.module.css";
import "../../foundation/tokens.css";
import {
  type QuietInterval,
  night,
  minutes,
  clock,
  summary,
  ranges,
} from "./model";
import s from "./quiet-hours-astra.module.css";

export type { QuietInterval } from "./model";
export type QuietHoursProps = Omit<
  ComponentPropsWithRef<"div">,
  "defaultValue" | "children" | "onChange"
> & {
  value?: QuietInterval;
  defaultValue?: QuietInterval;
  onChange?: (value: QuietInterval) => void;
  name?: string;
  label?: string;
  disabled?: boolean;
  readOnly?: boolean;
  size?: ControlSize;
};
type Endpoint = keyof QuietInterval;
type Drag = {
  endpoint: Endpoint;
  id: number;
  x: number;
  origin: number;
  span: number;
};
const percent = (n: number) => (n / 1440) * 100 + "%";
export function QuietHours({
  value,
  defaultValue = night,
  onChange,
  name,
  label = "Quiet hours",
  disabled,
  readOnly,
  size = "md",
  ref,
  className = "",
  ...props
}: QuietHoursProps) {
  const drag = useRef<Drag | null>(null);
  const [raw, set, node] = useControl(value, defaultValue, ref, {
    onReset: () => {
      drag.current = null;
    },
  });
  const start = minutes(raw.start, 1320),
    end = minutes(raw.end, 420);
  const current = { start: clock(start), end: clock(end) };
  const blocked = disabled || readOnly;
  function change(endpoint: Endpoint, time: string) {
    if (blocked || time === current[endpoint] || minutes(time, -1) < 0) return;
    const next = { ...current, [endpoint]: time };
    set(next);
    onChange?.(next);
  }
  function cancel() {
    const d = drag.current;
    drag.current = null;
    if (d) change(d.endpoint, clock(d.origin));
  }
  function handle(endpoint: Endpoint, n: number) {
    return (
      <div
        role="slider"
        tabIndex={disabled ? -1 : 0}
        aria-label={"Quiet " + endpoint}
        aria-valuemin={0}
        aria-valuemax={1439}
        aria-valuenow={n}
        aria-valuetext={current[endpoint]}
        aria-readonly={readOnly}
        aria-disabled={disabled}
        className={s.handle}
        style={{ left: percent(n) }}
        data-endpoint={endpoint}
        onKeyDown={(e) => {
          if (e.key === "Escape" && drag.current) {
            e.preventDefault();
            cancel();
            return;
          }
          if (blocked || drag.current) return;
          const back = (Math.ceil(n / 15) - 1) * 15,
            forward = (Math.floor(n / 15) + 1) * 15;
          const next: Record<string, number> = {
            ArrowLeft: back,
            ArrowDown: back,
            ArrowRight: forward,
            ArrowUp: forward,
            Home: 0,
            End: 1439,
            PageUp: n + 60,
            PageDown: n - 60,
          };
          if (Object.hasOwn(next, e.key)) {
            e.preventDefault();
            change(endpoint, clock(next[e.key]!));
          }
        }}
        onPointerDown={(e) => {
          if (blocked || e.button !== 0 || drag.current) return;
          const el = e.currentTarget;
          el.focus({ preventScroll: true });
          el.setPointerCapture(e.pointerId);
          drag.current = {
            id: e.pointerId,
            x: e.clientX,
            origin: n,
            endpoint,
            span: Math.max(1, el.parentElement!.getBoundingClientRect().width),
          };
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d || d.id !== e.pointerId || d.endpoint !== endpoint) return;
          change(
            endpoint,
            clock(
              15 *
                Math.round(d.origin / 15 + ((e.clientX - d.x) * 96) / d.span),
            ),
          );
        }}
        onPointerUp={(e) => {
          if (drag.current?.id === e.pointerId) drag.current = null;
        }}
        onLostPointerCapture={(e) => {
          if (drag.current?.id === e.pointerId) cancel();
        }}
        onPointerCancel={(e) => {
          if (drag.current?.id === e.pointerId) cancel();
        }}
      >
        <span aria-hidden />
      </div>
    );
  }
  function time(endpoint: Endpoint, caption: string) {
    const n = endpoint === "start" ? start : end;
    return (
      <div className={s.time}>
        <TimePicker
          label={caption}
          size={size}
          value={new Time(Math.floor(n / 60), n % 60)}
          hourCycle={24}
          minuteStep={15}
          disabled={disabled}
          readOnly={readOnly}
          placement={endpoint === "start" ? "bottom start" : "bottom end"}
          onChange={(v) => {
            if (v) change(endpoint, clock(v.hour * 60 + v.minute));
          }}
        />
        {name && (
          <input
            type="hidden"
            name={name + "." + endpoint}
            value={current[endpoint]}
            disabled={disabled}
          />
        )}
      </div>
    );
  }
  return (
    <div
      {...props}
      ref={node}
      role="group"
      aria-label={props["aria-label"] ?? label}
      className={[ui.stack, s.root, className].join(" ")}
      data-size={size}
    >
      <div className={s.caption}>
        <HugeiconsIcon
          icon={Moon02Icon}
          size={17}
          strokeWidth={2}
          aria-hidden
        />
        <strong>{label}</strong>
        <output>{summary(start, end)}</output>
      </div>
      <div
        dir="ltr"
        className={s.timeline}
        data-disabled={disabled}
        data-close={Math.abs(start - end) < 230}
      >
        <div className={s.track} aria-hidden>
          {ranges(start, end).map(([a, b]) => (
            <i key={a} style={{ left: percent(a), width: percent(b - a) }} />
          ))}
          <span />
        </div>
        {handle("start", start)}
        {handle("end", end)}
        <div className={s.ticks} aria-hidden>
          {["00", "06", "12", "18", "24"].map((t) => (
            <span key={t}>{t}</span>
          ))}
        </div>
      </div>
      <div className={s.fields}>
        {time("start", "Start")}
        {time("end", "End")}
      </div>
    </div>
  );
}
