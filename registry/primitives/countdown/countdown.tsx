"use client";
import {
  useEffect,
  useEffectEvent,
  useState,
  useRef,
  useMemo,
  type ComponentPropsWithRef,
  type CSSProperties,
  type ReactNode,
} from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { CheckmarkCircle02Icon } from "@hugeicons/core-free-icons";
import { RollingValue } from "../../foundation/rolling-value";
import { SmoothFace } from "../../foundation/smooth-face";
import type { ControlSize } from "../../foundation/field";
import {
  deadline,
  allUnits,
  lengths,
  splitTime,
  type CountdownUnit,
} from "./deadline";
import "../../foundation/tokens.css";
import s from "./countdown.module.css";
export type { CountdownUnit } from "./deadline";

export type CountdownProps = Omit<ComponentPropsWithRef<"div">, "children"> & {
  target: Date | number | string;
  timeZone?: string;
  clock?: () => number;
  units?: readonly CountdownUnit[];
  labels?: Partial<Record<CountdownUnit, string>>;
  label?: string;
  completeLabel?: ReactNode;
  invalidLabel?: ReactNode;
  onComplete?: () => void;
  variant?: "compact" | "clock" | "tiles" | "labels";
  size?: ControlSize;
  /** Pixel numbers or CSS font sizes. Each scale can be set independently. */
  numberSize?: CSSProperties["fontSize"];
  labelSize?: CSSProperties["fontSize"];
};
export function Countdown({
  target,
  timeZone,
  clock = Date.now,
  units = allUnits,
  labels,
  label = "Time remaining",
  completeLabel = "Complete",
  invalidLabel = "Invalid deadline",
  onComplete,
  variant = "labels",
  size = "md",
  numberSize,
  labelSize,
  className,
  style,
  ...props
}: CountdownProps) {
  const value = typeof target === "string" ? target : Number(target);
  const end = useMemo(() => deadline(value, timeZone), [value, timeZone]);
  const [tick, update] = useState<{ end: number; now: number } | null>(null);
  const now = tick?.end === end ? tick.now : null;
  const valid = Number.isFinite(end) && (now === null || Number.isFinite(now));
  const left = now === null ? 0 : Math.max(0, end - now);
  const parts = splitTime(valid ? left : 0, units);
  const interval = 1000 * lengths[parts.at(-1)!.unit];
  const done = valid && now !== null && left === 0;
  const fired = useRef<number | null>(null);
  const finish = useEffectEvent(() => onComplete?.());
  const read = useEffectEvent(() => clock());
  useEffect(() => {
    if (!Number.isFinite(end)) return;
    let timer: ReturnType<typeof setTimeout>;
    function refresh() {
      clearTimeout(timer);
      const instant = read();
      update({ end, now: instant });
      const remaining = end - instant;
      if (remaining > 0) {
        fired.current = null;
        // Align to the deadline instead of subtracting ticks after a suspended tab.
        const delay = document.hidden
          ? remaining
          : remaining % interval || interval;
        timer = setTimeout(refresh, Math.min(2147483647, Math.max(1, delay)));
      } else if (Number.isFinite(instant) && fired.current !== end) {
        fired.current = end;
        finish();
      }
    }
    refresh();
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [end, interval]);
  const spoken = parts
    .map(
      ({ unit, value }) =>
        value +
        " " +
        (labels?.[unit] ?? (value === 1 ? unit.slice(0, -1) : unit)),
    )
    .join(", ");
  return (
    <div
      {...props}
      className={[s.root, className].filter(Boolean).join(" ")}
      style={
        {
          "--nook-countdown-number-size":
            typeof numberSize === "number" ? numberSize + "px" : numberSize,
          "--nook-countdown-label-size":
            typeof labelSize === "number" ? labelSize + "px" : labelSize,
          ...style,
        } as CSSProperties
      }
      data-size={size}
      data-variant={variant}
    >
      {valid && (
        <span
          role={done ? undefined : "timer"}
          aria-hidden={done || undefined}
          aria-label={now === null ? label : label + ", " + spoken}
          className={s.row}
        >
          {parts.map(({ unit, value }, index) => (
            <span key={unit} aria-hidden className={s.part}>
              {index > 0 && variant === "clock" && (
                <span className={s.colon}>:</span>
              )}
              <span className={s.unit}>
                {variant === "tiles" && <SmoothFace radius="scaled" />}
                <RollingValue
                  value={value}
                  text={now === null ? "––" : String(value).padStart(2, "0")}
                />
                {variant !== "clock" && (
                  <span className={s.name}>
                    {labels?.[unit] ?? (variant === "compact" ? unit[0] : unit)}
                  </span>
                )}
              </span>
            </span>
          ))}
        </span>
      )}
      <span role="status" className={s.status} data-error={!valid}>
        {!valid ? (
          invalidLabel
        ) : done ? (
          <>
            <HugeiconsIcon
              icon={CheckmarkCircle02Icon}
              size="1.25em"
              aria-hidden
            />
            {completeLabel}
          </>
        ) : null}
      </span>
    </div>
  );
}
