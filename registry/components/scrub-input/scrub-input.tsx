"use client";
import { useFitWidth, type WidthMode } from "../../foundation/fit-width";
import { useControl } from "../../foundation/use-control";
import { SmoothFace } from "../../foundation/smooth-face";
import smooth from "../../foundation/smooth.module.css";
import ui from "../../foundation/surface.module.css";
import s from "../../foundation/editing.module.css";
import type { ControlSize } from "../../foundation/field";
import "../../foundation/tokens.css";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowLeftRightIcon } from "@hugeicons/core-free-icons";
import { FormField, fieldProps } from "../../primitives/form-field/form-field";
import { Input } from "../../primitives/input/input";
import { Tooltip } from "../../primitives/tooltip/tooltip";
import {
  useLayoutEffect,
  useState,
  useRef,
  type ComponentPropsWithRef,
} from "react";
import { evaluateScrubExpression, normalizeScrub } from "./math";
import { MorphSelect } from "../../primitives/morph-select/morph-select";
import { RollingValue } from "../../foundation/rolling-value";
import m from "./scrub-input.module.css";
export { evaluateScrubExpression } from "./math";
type Source = "drag" | "type" | "key" | "reset";
type Handler = (
  value: number,
  details: { source: Source; unit: string },
) => void;
export type ScrubInputProps = Omit<
  ComponentPropsWithRef<"input">,
  | "children"
  | "value"
  | "defaultValue"
  | "onChange"
  | "type"
  | "size"
  | "min"
  | "max"
  | "step"
> & {
  widthMode?: WidthMode;
  label: string;
  value?: number;
  defaultValue?: number;
  onChange?: Handler;
  onCommit?: Handler;
  unit?: string;
  defaultUnit?: string;
  units?: readonly string[];
  onUnitChange?: (unit: string) => void;
  size?: ControlSize;
  min?: number;
  max?: number;
  step?: number;
  fineStep?: number;
  coarseStep?: number;
  precision?: number;
  pixelsPerStep?: number;
  wrap?: boolean;
  track?: boolean;
  resetValue?: number;
  description?: string;
  error?: string;
  variant?: "outline" | "soft" | "surface";
};
export function ScrubInput({
  widthMode = "fill",
  label,
  value,
  defaultValue = 0,
  onChange,
  onCommit,
  unit,
  defaultUnit,
  units = [],
  onUnitChange,
  size = "md",
  min = -Infinity,
  max = Infinity,
  step = 1,
  fineStep = step / 10,
  coarseStep = step * 10,
  precision = Math.max(1, String(fineStep).split(".")[1]?.length ?? 0),
  pixelsPerStep = 5,
  wrap = false,
  track = true,
  resetValue = defaultValue,
  description,
  error,
  variant,
  id,
  className,
  ref,
  name,
  onKeyDown,
  onFocus,
  onBlur,
  ...props
}: ScrubInputProps) {
  const measure = useFitWidth(widthMode);
  const [current, set, input] = useControl<number, HTMLInputElement>(
      value,
      defaultValue,
      ref,
      {
        form: props.form,
        onReset: () => {
          choose(defaultUnit ?? units[0] ?? "");
          type(null);
          invalid(false);
          drag.current = null;
          press(false);
        },
      },
    ),
    [local, choose] = useState(defaultUnit ?? units[0] ?? ""),
    suffix = unit ?? local;
  const [draft, type] = useState<string | null>(null),
    [bad, invalid] = useState(false),
    [active, press] = useState(false);
  const drag = useRef<{
      id: number;
      x: number;
      start: number;
      latest: number;
    } | null>(null),
    locked = props.disabled || props.readOnly;
  const clamp = (n: number) => normalizeScrub(n, min, max, precision, wrap);
  const speed = (e: { shiftKey: boolean; altKey: boolean }) =>
    e.altKey ? fineStep : e.shiftKey ? coarseStep : step;
  function swap(u: string) {
    choose(u);
    onUnitChange?.(u);
  }
  function update(n: number, source: Source, next = suffix) {
    if (locked || !Number.isFinite(n)) return;
    const v = clamp(n);
    set(v);
    invalid(false);
    type(null);
    onChange?.(v, { unit: next, source });
    if (source !== "drag") onCommit?.(v, { unit: next, source });
  }
  const parsed =
    draft === null
      ? { value: current, unit: suffix }
      : evaluateScrubExpression(draft, [...units, suffix]);
  const problem = "Check the expression.";
  const valid = !!parsed;
  useLayoutEffect(() => {
    input.current?.setCustomValidity(valid ? "" : problem);
  }, [input, valid]);
  function commit() {
    if (draft === null) return;
    if (!parsed) {
      invalid(true);
      return;
    }
    if (parsed.unit && parsed.unit !== suffix) swap(parsed.unit);
    update(parsed.value, "type", parsed.unit);
  }
  const fraction =
    Number.isFinite(max - min) && max > min ? (current - min) / (max - min) : 0;
  return (
    <FormField
      id={id}
      label={label}
      size={size}
      description={description}
      required={props.required}
      error={error || (bad ? problem : undefined)}
      hideLabel
    >
      {(control) => (
        <div
          className={[ui.field, s.field, m.root].join(" ")}
          data-width={widthMode}
          data-active={active}
          data-disabled={props.disabled}
          data-variant={variant}
        >
          <SmoothFace />
          {track && Number.isFinite(max - min) && max > min && (
            <div className={[smooth.clip, m.mask].join(" ")}>
              <div
                className={m.track}
                style={{
                  width: Math.min(100, Math.max(0, 100 * fraction)) + "%",
                }}
              />
            </div>
          )}
          <Tooltip
            content="Drag to adjust · Double-click to reset"
            disabled={locked || active}
          >
            <span
              className={m.grip}
              onDoubleClick={() => update(resetValue, "reset")}
              onPointerDown={(e) => {
                if (!parsed || locked || e.button !== 0 || !e.isPrimary) return;
                e.preventDefault();
                if (draft !== null) commit();
                e.currentTarget.setPointerCapture(e.pointerId);
                drag.current = {
                  id: e.pointerId,
                  x: e.clientX,
                  start: parsed.value,
                  latest: parsed.value,
                };
                press(true);
              }}
              onPointerMove={(e) => {
                const d = drag.current;
                if (!d || d.id !== e.pointerId) return;
                const n = clamp(
                  d.start +
                    Math.round((e.clientX - d.x) / Math.max(1, pixelsPerStep)) *
                      speed(e),
                );
                if (n !== d.latest) {
                  d.latest = n;
                  update(n, "drag");
                }
              }}
              onPointerUp={(e) => {
                const d = drag.current;
                if (d?.id === e.pointerId) {
                  drag.current = null;
                  press(false);
                  if (d.start !== d.latest)
                    onCommit?.(d.latest, { source: "drag", unit: suffix });
                }
              }}
              onLostPointerCapture={() => {
                if (drag.current) {
                  update(drag.current.start, "drag");
                  drag.current = null;
                  press(false);
                }
              }}
            >
              <HugeiconsIcon icon={ArrowLeftRightIcon} aria-hidden size={15} />
              {label}
            </span>
          </Tooltip>
          <div className={[m.amount, s.area].join(" ")}>
            <span
              ref={measure}
              className={s.probe}
              aria-hidden
              data-value={draft ?? String(current)}
            />
            <Input
              variant="inset"
              {...props}
              {...fieldProps(control, props)}
              data-nook-field={name}
              ref={input}
              className={[m.input, className].filter(Boolean).join(" ")}
              value={draft ?? String(current)}
              data-editing={draft != null}
              onInvalid={(e) => {
                props.onInvalid?.(e);
                invalid(true);
              }}
              onChange={(e) => {
                type(e.target.value);
                invalid(false);
              }}
              onFocus={(e) => {
                onFocus?.(e);
                if (!locked) {
                  e.target.select();
                }
              }}
              onBlur={(e) => {
                onBlur?.(e);
                commit();
              }}
              onKeyDown={(e) => {
                onKeyDown?.(e);
                if (locked || e.defaultPrevented || e.nativeEvent.isComposing)
                  return;
                if (e.key === "Enter") {
                  e.preventDefault();
                  commit();
                } else if (e.key === "Escape") {
                  type(null);
                  invalid(false);
                } else if (["ArrowLeft", "ArrowRight"].includes(e.key)) return;
                else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
                  e.preventDefault();
                  if (!parsed) return invalid(true);
                  if (parsed.unit && parsed.unit !== suffix) swap(parsed.unit);
                  update(
                    parsed.value + (e.key === "ArrowUp" ? 1 : -1) * speed(e),
                    "key",
                    parsed.unit,
                  );
                } else if (
                  draft === null &&
                  (e.key === "Home" || e.key === "End")
                ) {
                  e.preventDefault();
                  update(e.key === "Home" ? min : max, "key");
                }
              }}
            />
            {draft == null && (
              <span className={m.value} aria-hidden>
                <RollingValue value={current} text={String(current)} />
              </span>
            )}
          </div>
          {units.length > 1 ? (
            <div className={m.units}>
              <MorphSelect
                hideLabel
                size="sm"
                label="Unit"
                value={suffix}
                onChange={swap}
                disabled={locked}
                items={units.map((v) => ({ value: v, label: v }))}
                panelWidth={120}
                variant="ghost"
              />
            </div>
          ) : (
            suffix && <span className={m.suffix}>{suffix}</span>
          )}
          {name && (
            <input
              type="hidden"
              form={props.form}
              name={name}
              value={
                draft === null ? current : parsed ? clamp(parsed.value) : ""
              }
              disabled={props.disabled}
            />
          )}
        </div>
      )}
    </FormField>
  );
}
