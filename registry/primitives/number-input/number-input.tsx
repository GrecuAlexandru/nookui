"use client";
import { HugeiconsIcon } from "@hugeicons/react";
import { Add01Icon, MinusSignIcon } from "@hugeicons/core-free-icons";
import { Feedback } from "../../foundation/feedback";
import "../../foundation/tokens.css";
import { SmoothFace } from "../../foundation/smooth-face";
import { type ControlSize } from "../../foundation/field";
import ui from "../../foundation/surface.module.css";
import * as A from "react-aria-components";
import { RollingValue } from "../../foundation/rolling-value";
import s from "./number-input.module.css";
import { useRef, useState, type ReactNode, type Ref } from "react";
export type NumberInputProps = Omit<
  A.NumberFieldProps,
  | "children"
  | "isDisabled"
  | "isReadOnly"
  | "isRequired"
  | "isInvalid"
  | "minValue"
  | "maxValue"
> & {
  ref?: Ref<HTMLDivElement>;
  label: string;
  hideLabel?: boolean;
  scrub?: boolean;
  min?: number;
  max?: number;
  disabled?: boolean;
  readOnly?: boolean;
  required?: boolean;
  size?: ControlSize;
  variant?: "outline" | "soft" | "ghost" | "surface" | "underlined";
  controls?: "split" | "end" | "none";
  description?: ReactNode;
  error?: ReactNode;
  placeholder?: string;
};
export function NumberInput({
  label,
  hideLabel,
  scrub = true,
  min,
  max,
  disabled,
  readOnly,
  required,
  size = "md",
  variant = "outline",
  controls = "end",
  description,
  error,
  placeholder,
  className,
  ...props
}: NumberInputProps) {
  const [rolling, setRolling] = useState(false);
  const drag = useRef<{
    id: number;
    x: number;
    from: number;
    moved: boolean;
  } | null>(null);
  const draggable = scrub && !disabled && !readOnly;
  const [pressedKey, setPressedKey] = useState<string | null>(null);
  const step = (up: boolean) => (
    <A.Button
      slot={up ? "increment" : "decrement"}
      className={ui.action + " " + s.step}
      data-key-pressed={pressedKey === (up ? "ArrowUp" : "ArrowDown")}
      onPressStart={() => setRolling(true)}
    >
      <SmoothFace radius={7} />
      <HugeiconsIcon
        icon={up ? Add01Icon : MinusSignIcon}
        size={16}
        aria-hidden
        strokeWidth={2}
      />
    </A.Button>
  );
  return (
    <A.NumberField
      {...props}
      minValue={min}
      maxValue={max}
      isRequired={required}
      isReadOnly={readOnly}
      isDisabled={disabled}
      isInvalid={!!error}
      aria-label={hideLabel ? label : undefined}
      className={A.composeRenderProps(className, (c) =>
        [ui.stack, c].filter(Boolean).join(" "),
      )}
      data-size={size}
    >
      {({ state }) => (
        <>
          {!hideLabel && (
            <A.Label>
              <span
                className={s.label}
                data-scrub={draggable}
                title={draggable ? "Drag to adjust" : undefined}
                onPointerDown={(e) => {
                  drag.current = null;
                  if (
                    !draggable ||
                    !e.isPrimary ||
                    e.button !== 0 ||
                    !Number.isFinite(state.numberValue)
                  )
                    return;
                  drag.current = {
                    id: e.pointerId,
                    x: e.clientX,
                    from: state.numberValue,
                    moved: false,
                  };
                  e.currentTarget.setPointerCapture(e.pointerId);
                }}
                onPointerMove={(e) => {
                  const d = drag.current;
                  if (
                    !draggable ||
                    !d ||
                    d.id !== e.pointerId ||
                    !e.currentTarget.hasPointerCapture(e.pointerId)
                  )
                    return;
                  const steps = Math.trunc((e.clientX - d.x) / 8);
                  if (!steps && !d.moved) return;
                  d.moved = true;
                  setRolling(true);
                  const next = Number(
                    (d.from + steps * (props.step ?? 1)).toPrecision(14),
                  );
                  state.setNumberValue(
                    Math.max(min ?? -Infinity, Math.min(max ?? Infinity, next)),
                  );
                }}
                onClick={(e) => {
                  if (drag.current?.moved && e.detail) e.preventDefault();
                  drag.current = null;
                }}
              >
                {label}
              </span>
            </A.Label>
          )}
          <A.Group
            className={ui.field + " " + s.field}
            data-variant={variant}
            data-controls={controls}
            style={{ paddingInline: controls === "none" ? 12 : 4 }}
          >
            <SmoothFace />
            {controls === "split" && step(false)}
            <span
              className={s.value}
              data-rolling={rolling && !!state.inputValue}
            >
              <A.Input
                placeholder={placeholder}
                className={ui.input}
                onKeyDownCapture={(e) => {
                  if (
                    !e.shiftKey &&
                    (e.key === "ArrowUp" || e.key === "ArrowDown")
                  )
                    setPressedKey(e.key);
                  setRolling(
                    [
                      "ArrowUp",
                      "ArrowDown",
                      "PageUp",
                      "PageDown",
                      "Home",
                      "End",
                    ].includes(e.key) && !e.shiftKey,
                  );
                }}
                onKeyUpCapture={(e) => {
                  if (e.key === pressedKey) setPressedKey(null);
                }}
                onPointerDown={() => setRolling(false)}
                onInput={() => setRolling(false)}
                onBlur={() => {
                  setPressedKey(null);
                  setRolling(false);
                }}
              />
              <span aria-hidden="true" className={s.display}>
                <RollingValue
                  value={state.numberValue}
                  text={state.inputValue}
                />
              </span>
            </span>
            {controls === "end" && step(false)}
            {controls !== "none" && step(true)}
          </A.Group>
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
      )}
    </A.NumberField>
  );
}
