"use client";
import {
  useCallback,
  useRef,
  useState,
  type ComponentPropsWithRef,
} from "react";
import { useControl } from "../../foundation/use-control";
import { RollingValue } from "../../foundation/rolling-value";
import { SmoothFace } from "../../foundation/smooth-face";
import type { ControlSize } from "../../foundation/field";
import ui from "../../foundation/surface.module.css";
import field from "../../foundation/field.module.css";
import "../../foundation/tokens.css";
import { type Thresholds, clamp, normalize, category } from "./model";
import s from "./threshold-scale.module.css";

export type { Thresholds } from "./model";
export type ThresholdScaleProps = Omit<
  ComponentPropsWithRef<"div">,
  "defaultValue" | "onChange" | "children"
> & {
  reading: number;
  value?: Thresholds;
  defaultValue?: Thresholds;
  onChange?: (value: Thresholds) => void;
  label?: string;
  name?: string;
  size?: ControlSize;
  disabled?: boolean;
  readOnly?: boolean;
};
type Key = keyof Thresholds;
const initial = { warning: 70, critical: 90 };
const keys: Key[] = ["warning", "critical"];
const titles = { warning: "Warning", critical: "Critical" };
type Draft = { key: Key; text: string; from: number };
type Drag = { key: Key; start: number; id: number; x: number; width: number };
export function ThresholdScale({
  reading,
  value,
  defaultValue = initial,
  onChange,
  label = "Thresholds",
  name,
  size = "md",
  disabled,
  readOnly,
  ref,
  className = "",
  ...props
}: ThresholdScaleProps) {
  // The target width is fixed in pixels while cutoffs use percentages.
  const [trackWidth, setTrackWidth] = useState(216);
  const measure = useCallback((element: HTMLDivElement | null) => {
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setTrackWidth(entry.contentRect.width);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const [draft, write] = useState<Draft | null>(null);
  const [stepping, setStepping] = useState<Key | null>(null);
  const drag = useRef<Drag | null>(null);
  const [raw, set, node] = useControl(value, defaultValue, ref, {
    onReset: () => {
      write(null);
      setStepping(null);
      drag.current = null;
    },
  });
  const current = normalize(raw);
  const { warning, critical } = current;
  const blocked = disabled || readOnly;
  const status = category(reading, current);
  const hasReading = Number.isFinite(reading);
  function limits(key: Key) {
    return key === "warning"
      ? { min: 0, max: critical - 1 }
      : { min: warning + 1, max: 100 };
  }
  function change(key: Key, n: number) {
    if (blocked || !Number.isFinite(n)) return;
    const { min, max } = limits(key);
    const next = clamp(n, min, max);
    if (next === current[key]) return;
    const result = { ...current, [key]: next };
    set(result);
    onChange?.(result);
  }
  function cancel() {
    const d = drag.current;
    drag.current = null;
    if (d) change(d.key, d.start);
  }
  function handle(key: Key) {
    const { min, max } = limits(key);
    const n = current[key];
    return (
      <div
        key={key}
        role="slider"
        aria-label={titles[key] + " threshold"}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={n}
        aria-valuetext={n + "%"}
        aria-disabled={disabled}
        aria-readonly={readOnly}
        tabIndex={disabled ? -1 : 0}
        className={s.handle}
        data-limit={key}
        style={{ left: n + "%" }}
        onKeyDown={(e) => {
          if (e.altKey || e.ctrlKey || e.metaKey || blocked) return;
          if (e.key === "Escape" && drag.current) {
            e.preventDefault();
            cancel();
            return;
          }
          if (drag.current) return;
          const targets: Record<string, number> = {
            Home: min,
            End: max,
            ArrowLeft: n - 1,
            ArrowRight: n + 1,
            ArrowUp: n + 1,
            ArrowDown: n - 1,
            PageUp: n + 10,
            PageDown: n - 10,
          };
          if (!Object.hasOwn(targets, e.key)) return;
          e.preventDefault();
          change(key, targets[e.key]!);
        }}
        onPointerDown={(e) => {
          if (blocked || e.button !== 0 || drag.current) return;
          const el = e.currentTarget;
          el.focus({ preventScroll: true });
          el.setPointerCapture(e.pointerId);
          drag.current = {
            id: e.pointerId,
            x: e.clientX,
            width: Math.max(1, el.parentElement!.getBoundingClientRect().width),
            start: n,
            key,
          };
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (d?.id === e.pointerId && d.key === key)
            change(key, d.start + (100 * (e.clientX - d.x)) / d.width);
        }}
        onPointerUp={(e) => {
          if (drag.current?.id === e.pointerId) drag.current = null;
        }}
        onPointerCancel={(e) => {
          if (drag.current?.id === e.pointerId) cancel();
        }}
        onLostPointerCapture={(e) => {
          if (drag.current?.id === e.pointerId) cancel();
        }}
      >
        <span />
      </div>
    );
  }
  function editor(key: Key) {
    const n = current[key],
      active = !blocked && draft?.key === key && draft.from === n;
    function commit() {
      if (active && draft.text.trim()) change(key, Number(draft.text));
      write(null);
    }
    return (
      <label className={ui.stack} key={key}>
        <span className={s.caption}>
          <i data-limit={key} />
          {titles[key]}
        </span>
        <span className={field.frame}>
          <input
            className={[field.input, field[size], s.input].join(" ")}
            type="number"
            inputMode="numeric"
            name={name ? name + "." + key : undefined}
            {...limits(key)}
            value={active ? draft.text : n}
            data-stepping={stepping === key && !active}
            disabled={disabled}
            readOnly={readOnly}
            onChange={(e) => {
              setStepping(null);
              write({ key, from: n, text: e.currentTarget.value });
            }}
            onPointerDown={() => setStepping(null)}
            onBlur={() => {
              setStepping(null);
              commit();
            }}
            onKeyDown={(e) => {
              if (e.nativeEvent.isComposing || blocked) return;
              if (
                !e.altKey &&
                !e.ctrlKey &&
                !e.metaKey &&
                (e.key === "ArrowUp" || e.key === "ArrowDown")
              ) {
                e.preventDefault();
                const from =
                  active && draft.text.trim() ? Number(draft.text) : n;
                write(null);
                setStepping(key);
                change(key, from + (e.key === "ArrowUp" ? 1 : -1));
                return;
              }
              setStepping(null);
              if (e.key === "Escape" && active) {
                e.preventDefault();
                e.stopPropagation();
                write(null);
              }
              if (e.key === "Enter") {
                e.preventDefault();
                commit();
              }
            }}
          />
          <SmoothFace className={field.face} ringClassName={field.ring} />
          <span
            className={[field.input, field[size], s.rolling].join(" ")}
            aria-hidden
          >
            <RollingValue value={n} text={String(n)} />
          </span>
          <span className={s.unit} aria-hidden>
            %
          </span>
        </span>
      </label>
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
        <output>
          {hasReading && (
            <RollingValue value={reading} text={reading + "% · "} />
          )}
          {status}
        </output>
      </div>
      <div
        dir="ltr"
        ref={measure}
        data-tight={(critical - warning) * trackWidth < 36 * 100}
        data-disabled={disabled}
        className={s.scale}
      >
        <div className={s.rail} aria-hidden>
          <span data-limit="warning" style={{ left: warning + "%" }} />
          <span data-limit="critical" style={{ left: critical + "%" }} />
        </div>
        {hasReading && (
          <span
            className={s.reading}
            style={{ left: Math.min(100, Math.max(0, reading)) + "%" }}
            aria-hidden
          />
        )}
        {keys.map(handle)}
        <div className={s.labels} aria-hidden>
          {[0, 25, 50, 75, 100].map((n) => (
            <span key={n}>{n}</span>
          ))}
        </div>
      </div>
      <div className={s.inputs}>{keys.map(editor)}</div>
    </div>
  );
}
