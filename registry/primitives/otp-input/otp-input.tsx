"use client";
import { Feedback } from "../../foundation/feedback";
import "../../foundation/tokens.css";
import s from "./otp-input.module.css";
import { SmoothFace } from "../../foundation/smooth-face";
import { useControl } from "../../foundation/use-control";
import { type ControlSize } from "../../foundation/field";
import ui from "../../foundation/surface.module.css";
import {
  useId,
  useState,
  useLayoutEffect,
  useRef,
  type ComponentPropsWithRef,
  type CSSProperties,
} from "react";
export type OTPInputProps = Omit<
  ComponentPropsWithRef<"input">,
  "size" | "type" | "value" | "defaultValue" | "onChange"
> & {
  label: string;
  length?: number;
  group?: number;
  size?: ControlSize;
  variant?: "outline" | "soft" | "underlined";
  mask?: boolean;
  alphanumeric?: boolean;
  error?: string;
  value?: string;
  defaultValue?: string;
  onChange?: (v: string) => void;
  onComplete?: (v: string) => void;
};
export function OTPInput({
  length = 6,
  group,
  mask,
  alphanumeric,
  size = "md",
  label,
  variant = "outline",
  error,
  disabled,
  value,
  defaultValue = "",
  onChange,
  onComplete,
  ref,
  onSelect,
  ...props
}: OTPInputProps) {
  const [v, set, node] = useControl(value, defaultValue, ref);
  const id = useId();
  const [pos, move] = useState(v.length);
  const current = Math.min(pos, v.length, length - 1);
  // A rejected autofill can be overwritten immediately, without taking focus
  // back from another field when a server response arrives late.
  useLayoutEffect(() => {
    if (error && v.length === length && node.current?.matches(":focus"))
      node.current.select();
  }, [error, length, v, node]);
  const marker = useRef<HTMLSpanElement>(null);
  const previous = useRef(current);
  useLayoutEffect(() => {
    const from = previous.current;
    previous.current = current;
    const ring = marker.current;
    const cell = ring?.parentElement;
    const old = cell?.parentElement?.children[from + 1] as
      HTMLElement | undefined;
    if (
      !ring?.animate ||
      !cell ||
      !old ||
      from === current ||
      !node.current?.matches(":focus") ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const travel = old.offsetLeft - cell.offsetLeft;
    const glide = ring.animate(
      [
        { transform: "translateX(" + travel + "px)" },
        { transform: "translateX(0)" },
      ],
      { duration: 195, easing: "cubic-bezier(.16,.88,.28,1)" },
    );
    return () => glide.cancel();
  }, [current, node]);
  return (
    <label
      className={ui.stack}
      data-size={size}
      data-disabled={disabled}
      data-invalid={!!error}
    >
      {label}
      <span
        className={s.row}
        data-complete={!error && v.length === length}
        data-invalid={!!error}
      >
        <input
          autoComplete="one-time-code"
          inputMode={alphanumeric ? "text" : "numeric"}
          {...props}
          ref={node}
          type={mask ? "password" : "text"}
          disabled={disabled}
          aria-label={label}
          aria-invalid={!!error}
          aria-describedby={error ? id : undefined}
          value={v}
          onSelect={(e) => {
            move(e.currentTarget.selectionStart ?? 0);
            onSelect?.(e);
          }}
          onChange={(e) => {
            const next = e.target.value
              .replace(alphanumeric ? /[^a-z0-9]/gi : /\D/g, "")
              .slice(0, length);
            if (next === v) return;
            set(next);
            onChange?.(next);
            move(Math.min(next.length, e.target.selectionStart ?? next.length));
            if (next.length === length && next !== v) onComplete?.(next);
          }}
        />
        {Array.from({ length }, (_, i) => (
          <span
            key={i}
            aria-hidden
            data-current={i === current}
            data-filled={!!v[i]}
            data-variant={variant}
            className={ui.field}
            style={
              {
                "--delay": Math.min(i, 8) * 28 + "ms",
                marginInlineStart: group && i && i % group === 0 ? 7 : 0,
              } as CSSProperties
            }
            onPointerDown={(e) => {
              if (disabled) return;
              e.preventDefault();
              node.current?.focus();
              node.current?.setSelectionRange(i, i + 1);
              move(i);
            }}
          >
            <SmoothFace radius={10} />
            {i === current && (
              <span ref={marker} className={s.cursor}>
                <SmoothFace radius={10} />
              </span>
            )}
            {v[i] && (
              <span key={v[i]} className={s.digit}>
                {mask ? "•" : v[i]}
              </span>
            )}
          </span>
        ))}
      </span>
      <Feedback error={error}>
        {error && (
          <span role="alert" id={id} className={ui.error}>
            {error}
          </span>
        )}
      </Feedback>
    </label>
  );
}
