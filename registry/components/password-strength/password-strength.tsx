"use client";
import { useControl } from "../../foundation/use-control";
import s from "../../foundation/editing.module.css";
import type { ControlSize } from "../../foundation/field";
import "../../foundation/tokens.css";
import { FormField, fieldProps } from "../../primitives/form-field/form-field";
import { Button } from "../../primitives/button/button";
import { IconMorph } from "../../primitives/icon-morph/icon-morph";
import { Input } from "../../primitives/input/input";
import type { ComponentPropsWithRef, CSSProperties, ReactNode } from "react";
import { useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Tick02Icon } from "@hugeicons/core-free-icons";
import { RollingValue } from "../../foundation/rolling-value";
import clip from "../../foundation/smooth.module.css";
import m from "./password-strength.module.css";
export type PasswordRule = {
  id: string;
  label: string;
  test: (v: string) => boolean;
  remaining?: (v: string) => number;
};
export function passwordRules(
  min = 8,
  count = (v: string) => Array.from(v).length,
): PasswordRule[] {
  return [
    {
      id: "length",
      label: min + " characters",
      test: (v) => count(v) >= min,
      remaining: (v) => Math.max(0, min - count(v)),
    },
    {
      id: "case",
      label: "Upper and lowercase",
      test: (v) => /\p{Lu}/u.test(v) && /\p{Ll}/u.test(v),
    },
    { id: "number", label: "One number", test: (v) => /\p{N}/u.test(v) },
    {
      id: "symbol",
      label: "One symbol",
      test: (v) => /[^\p{L}\p{N}\s]/u.test(v),
    },
  ];
}
export function checkPassword(
  v: string,
  rules = passwordRules(),
  shortLength = 8,
  count = (p: string) => Array.from(p).length,
) {
  const met = rules.filter((r) => r.test(v)).map((r) => r.id),
    short = !!v && count(v) < shortLength;
  return {
    met,
    short,
    level:
      !v || !rules.length
        ? 0
        : short
          ? 1
          : Math.max(1, Math.floor((met.length * 4) / rules.length)),
  };
}
export type PasswordStrengthProps = Omit<
  ComponentPropsWithRef<"input">,
  "size" | "type" | "value" | "defaultValue" | "onChange" | "children"
> & {
  label: string;
  value?: string;
  defaultValue?: string;
  onChange?: (value: string, result: ReturnType<typeof checkPassword>) => void;
  revealed?: boolean;
  onRevealedChange?: (v: boolean) => void;
  rules?: readonly PasswordRule[];
  shortLength?: number;
  countCharacters?: (v: string) => number;
  description?: ReactNode;
  error?: ReactNode;
  size?: ControlSize;
  meter?: "segments" | "bar" | "none";
  showRules?: boolean | "unmet";
  showReveal?: boolean;
  variant?: "outline" | "soft" | "surface";
  messages?: Partial<{
    levels: readonly string[];
    short: string;
    show: string;
    hide: string;
    meter: string;
    remaining: (n: number) => string;
    met: (met: number, total: number) => string;
  }>;
};
export function PasswordStrength({
  label,
  value,
  defaultValue = "",
  onChange,
  shortLength = 8,
  countCharacters,
  rules = passwordRules(shortLength, countCharacters),
  showRules = true,
  meter = "segments",
  showReveal = true,
  messages = {},
  revealed,
  onRevealedChange,
  variant = "outline",
  description,
  error,
  size = "md",
  ref,
  className,
  id,
  ...props
}: PasswordStrengthProps) {
  const [v, set, input] = useControl<string, HTMLInputElement>(
      value,
      defaultValue,
      ref,
      { form: props.form, onReset: () => toggle(false) },
    ),
    [visible, toggle] = useState(false),
    show = revealed ?? visible;
  const score = (p: string) =>
      checkPassword(p, [...rules], shortLength, countCharacters),
    result = score(v),
    level = result.level,
    pending = rules.filter((r) => !result.met.includes(r.id)),
    text = result.short
      ? (messages.short ?? "Too short")
      : (messages.levels?.[level] ??
        ["Not entered", "Weak", "Fair", "Good", "Strong"][level]!);
  return (
    <FormField
      id={id}
      label={label}
      size={size}
      description={description}
      error={error}
      required={props.required}
    >
      {(control) => (
        <>
          <div className={m.field}>
            <Input
              autoComplete="new-password"
              {...props}
              {...fieldProps(control, props)}
              ref={input}
              className={className}
              size={size}
              variant={variant}
              style={{
                paddingInlineEnd: showReveal
                  ? "calc(var(--h) + 4px)"
                  : undefined,
                ...props.style,
              }}
              type={show ? "text" : "password"}
              value={v}
              onChange={(e) => {
                set(e.target.value);
                onChange?.(e.target.value, score(e.target.value));
              }}
            />
            {showReveal && (
              <Button
                className={m.toggle}
                size="sm"
                iconOnly
                variant="ghost"
                disabled={props.disabled}
                aria-pressed={show}
                aria-label={
                  show
                    ? (messages.hide ?? "Hide password")
                    : (messages.show ?? "Show password")
                }
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  toggle(!show);
                  onRevealedChange?.(!show);
                }}
              >
                <IconMorph name="visibility" active={show} size={17} />
              </Button>
            )}
          </div>
          {meter !== "none" && (
            <div className={m.meter} data-level={level}>
              <div
                className={m.bars}
                role="meter"
                aria-valuemin={0}
                aria-valuemax={4}
                aria-valuenow={level}
                aria-valuetext={text}
                aria-label={messages.meter ?? "Password strength"}
              >
                {Array.from({ length: meter === "bar" ? 1 : 4 }, (_, i) => (
                  <span key={i} className={m.bar + " " + clip.clip}>
                    <span
                      style={
                        {
                          "--fill": meter === "bar" ? level / 4 : +(i < level),
                          // Pasted passwords fill outward from the start.
                          "--delay": i < level ? i * 35 + "ms" : "0ms",
                        } as CSSProperties
                      }
                    />
                  </span>
                ))}
              </div>
              {/* The reading sits below, so a longer word never resizes the bars. */}
              <div className={m.reading}>
                <span className={s.swap} key={text} role="status">
                  {text}
                </span>
                {rules.length > 0 && (
                  <span>
                    {messages.met?.(result.met.length, rules.length) ??
                      result.met.length + " of " + rules.length + " met"}
                  </span>
                )}
              </div>
            </div>
          )}
          {showRules && (showRules !== "unmet" || pending.length > 0) && (
            <ul role="list" className={m.rules} data-size={size}>
              {(showRules === "unmet" ? pending : rules).map((r) => {
                const pass = result.met.includes(r.id),
                  left = r.remaining?.(v);
                return (
                  <li key={r.id} data-ok={pass}>
                    <span className={s.hidden}>{pass ? "Met" : "Missing"}</span>
                    <span className={m.mark}>
                      {pass && (
                        <HugeiconsIcon
                          aria-hidden
                          icon={Tick02Icon}
                          strokeWidth={2.75}
                        />
                      )}
                    </span>
                    <span className={m.label}>{r.label}</span>
                    {!pass && left && v ? (
                      <small className={m.remaining}>
                        {messages.remaining?.(left) ?? (
                          <>
                            <RollingValue value={left} text={String(left)} />{" "}
                            more
                          </>
                        )}
                      </small>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}
    </FormField>
  );
}
