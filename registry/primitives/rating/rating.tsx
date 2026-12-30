"use client";
import { SliderOverlay } from "../../foundation/slider-overlay";
import {
  useId,
  useRef,
  useLayoutEffect,
  type PointerEvent,
  useState,
  type ComponentPropsWithRef,
  type ReactNode,
} from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { StarIcon, Cancel01Icon } from "@hugeicons/core-free-icons";
import { useControl } from "../../foundation/use-control";
import { SmoothFace } from "../../foundation/smooth-face";
import type { ControlSize } from "../../foundation/field";
import "../../foundation/tokens.css";
import s from "./rating.module.css";
export type RatingProps = Omit<
  ComponentPropsWithRef<"div">,
  "children" | "onChange" | "defaultValue"
> & {
  label: string;
  value?: number;
  defaultValue?: number;
  onChange?: (value: number) => void;
  max?: number;
  allowHalf?: boolean;
  allowClear?: boolean;
  showValue?: boolean;
  valueLabels?: readonly string[];
  emptyLabel?: string;
  icon?: ReactNode;
  readOnly?: boolean;
  disabled?: boolean;
  size?: ControlSize;
  name?: string;
  description?: ReactNode;
  error?: ReactNode;
  required?: boolean;
};
export function Rating({
  label,
  value,
  defaultValue = 0,
  onChange,
  max = 5,
  allowHalf,
  allowClear,
  showValue,
  valueLabels,
  emptyLabel = "Not rated",
  icon = <HugeiconsIcon aria-hidden icon={StarIcon} strokeWidth={1.6} />,
  readOnly,
  disabled,
  size = "md",
  name,
  description,
  error,
  required,
  ref,
  className,
  ...props
}: RatingProps) {
  const [current, set, node] = useControl<number, HTMLDivElement>(
    value,
    defaultValue,
    ref,
  );
  const [hover, preview] = useState<number | null>(null),
    id = useId();
  const count = Number.isFinite(max) ? Math.max(1, Math.floor(max)) : 5,
    step = allowHalf ? 0.5 : 1;
  const clamp = (n: number) =>
    Math.min(count, Math.max(0, Math.round(n / step) * step));
  const committed = clamp(current),
    amount = disabled || readOnly ? committed : (hover ?? committed);
  const text = (n: number) =>
    n ? (valueLabels?.[Math.ceil(n) - 1] ?? n + " / " + count) : emptyLabel;
  const slider = useRef<HTMLInputElement>(null);
  useLayoutEffect(() => {
    slider.current?.setCustomValidity(
      required && !committed ? "Choose a rating." : "",
    );
  }, [required, committed, readOnly]);
  function pointerValue(e: PointerEvent<HTMLInputElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    const offset = e.currentTarget.matches(":dir(rtl)")
      ? r.right - e.clientX
      : e.clientX - r.left;
    return Math.max(
      step,
      clamp(Math.ceil(((offset / r.width) * count) / step) * step),
    );
  }
  const choices = Array.from({ length: count }, (_, i) => i);
  function commit(n: number) {
    preview(null);
    set(n);
    onChange?.(n);
  }
  return (
    <div
      {...props}
      ref={node}
      className={[s.root, className].join(" ")}
      data-size={size}
      data-disabled={disabled}
      data-error={!!error}
    >
      <div className={s.line}>
        <div
          className={s.stars}
          onPointerLeave={() => preview(null)}
          onPointerCancel={() => preview(null)}
          role={readOnly ? "img" : undefined}
          aria-label={readOnly ? label + ", " + text(committed) : undefined}
        >
          {choices.map((i) => (
            <span
              aria-hidden
              key={i}
              className={s.star}
              data-filled={amount > i}
            >
              {icon}
              <span
                style={{
                  clipPath:
                    "inset(0 " +
                    (100 - Math.min(1, Math.max(0, amount - i)) * 100) +
                    "% 0 0)",
                }}
              >
                {icon}
              </span>
            </span>
          ))}
          {!readOnly && (
            <SliderOverlay
              className={s.input}
              ref={slider}
              name={name}
              min={0}
              max={count}
              step={step}
              disabled={disabled}
              aria-label={label}
              aria-valuetext={text(committed)}
              aria-invalid={!!error}
              aria-describedby={error || description ? id : undefined}
              value={committed}
              onKeyDown={() => preview(null)}
              onChange={(e) => commit(Number(e.target.value))}
              onPointerDown={(e) => {
                if (disabled || e.button !== 0 || !e.isPrimary) return;
                e.preventDefault();
                e.currentTarget.focus();
                e.currentTarget.setPointerCapture(e.pointerId);
                preview(pointerValue(e));
              }}
              onPointerMove={(e) => {
                if (
                  !disabled &&
                  (e.pointerType === "mouse" ||
                    e.currentTarget.hasPointerCapture(e.pointerId))
                )
                  preview(pointerValue(e));
              }}
              onPointerUp={(e) => {
                if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
                const v = pointerValue(e);
                commit(allowClear && v === committed ? 0 : v);
              }}
              onLostPointerCapture={() => preview(null)}
            />
          )}
        </div>
        {showValue && (
          <span className={s.readout}>
            {/* Keep pointer targets fixed as the preview changes width. */}
            {[
              emptyLabel,
              text(count),
              text(count - step),
              ...(valueLabels ?? []),
            ].map((label, index) => (
              <span aria-hidden key={index}>
                {label}
              </span>
            ))}
            <span key={text(amount)} className={s.value}>
              {text(amount)}
            </span>
          </span>
        )}
        {allowClear && !readOnly && (
          <button
            type="button"
            className={s.clear}
            disabled={disabled || !committed}
            aria-label="Clear rating"
            onClick={() => {
              slider.current?.focus({ preventScroll: true });
              commit(0);
            }}
          >
            <SmoothFace radius={6} />
            <HugeiconsIcon aria-hidden icon={Cancel01Icon} size={14} />
          </button>
        )}
      </div>
      {readOnly && name && (
        <input
          type="hidden"
          name={name}
          disabled={disabled}
          value={committed}
        />
      )}
      {(error || description) && (
        <span id={id} role={error ? "alert" : undefined} className={s.hint}>
          {error || description}
        </span>
      )}
    </div>
  );
}
