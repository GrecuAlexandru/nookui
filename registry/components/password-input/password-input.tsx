"use client";
import { IconMorph } from "../../primitives/icon-morph/icon-morph";
import { Feedback } from "../../foundation/feedback";
import "../../foundation/tokens.css";
import s from "./password-input.module.css";
import { Button } from "../../primitives/button/button";
import { useControl } from "../../foundation/use-control";
import { type ControlSize } from "../../foundation/field";
import ui from "../../foundation/surface.module.css";
import { useId, useState, type ReactNode } from "react";
import { Input, type InputProps } from "../../primitives/input/input";
export type PasswordInputProps = Omit<
  InputProps,
  "type" | "value" | "defaultValue" | "onChange" | "size"
> & {
  label: string;
  hideLabel?: boolean;
  size?: ControlSize;
  error?: ReactNode;
  description?: ReactNode;
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  revealable?: boolean;
  defaultVisible?: boolean;
  onVisibilityChange?: (visible: boolean) => void;
};
export function PasswordInput({
  label,
  hideLabel,
  size = "md",
  error,
  description,
  value,
  defaultValue = "",
  onChange,
  ref,
  id,
  disabled,
  readOnly,
  revealable = true,
  defaultVisible = false,
  onVisibilityChange,
  ...props
}: PasswordInputProps) {
  const uid = useId(),
    target = id ?? uid + "-field";
  const [visible, toggle] = useState(defaultVisible);
  const [text, set, node] = useControl(value, defaultValue, ref, {
    form: props.form,
    onReset: () => toggle(defaultVisible),
  });
  function edit(v: string) {
    set(v);
    onChange?.(v);
  }
  return (
    <div className={ui.stack} data-size={size}>
      {!hideLabel && <label htmlFor={target}>{label}</label>}
      <div className={s.wrap}>
        <Input
          aria-label={hideLabel ? label : undefined}
          type={visible ? "text" : "password"}
          autoComplete="current-password"
          {...props}
          aria-invalid={error ? true : (props["aria-invalid"] ?? false)}
          aria-describedby={
            [props["aria-describedby"], (error || description) && uid]
              .filter(Boolean)
              .join(" ") || undefined
          }
          ref={node}
          id={target}
          size={size}
          style={{
            paddingInlineEnd: revealable ? "calc(var(--h) + 4px)" : undefined,
            ...props.style,
          }}
          disabled={disabled}
          readOnly={readOnly}
          value={text}
          onChange={(e) => edit(e.target.value)}
        />
        {revealable && (
          <Button
            size="sm"
            variant="ghost"
            iconOnly
            className={s.toggle}
            aria-label={visible ? "Hide password" : "Show password"}
            disabled={disabled}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              toggle(!visible);
              onVisibilityChange?.(!visible);
            }}
          >
            <IconMorph name="visibility" active={visible} size={17} />
          </Button>
        )}
      </div>
      <Feedback error={error}>
        {(error || description) && (
          <span
            id={uid}
            role={error ? "alert" : undefined}
            className={error ? ui.error : ui.hint}
          >
            {error || description}
          </span>
        )}
      </Feedback>
    </div>
  );
}
