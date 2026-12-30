"use client";
import { Input } from "../../primitives/input/input";
import { useControl } from "../../foundation/use-control";
import { SmoothFace } from "../../foundation/smooth-face";
import ui from "../../foundation/surface.module.css";
import s from "../../foundation/editing.module.css";
import type { ControlSize } from "../../foundation/field";
import "../../foundation/tokens.css";
import { FormField, fieldProps } from "../../primitives/form-field/form-field";
import { Button } from "../../primitives/button/button";
import {
  useMemo,
  useState,
  type ComponentPropsWithRef,
  type ReactNode,
} from "react";
import { MorphSelect } from "../../primitives/morph-select/morph-select";
import m from "./money-input.module.css";
import { currencyFormat, parseAmount } from "./money";
import { RollingValue } from "../../foundation/rolling-value";
const initialCurrencies = [
  "USD",
  "EUR",
  "GBP",
  "JPY",
  "CAD",
  "AUD",
  "CHF",
  "INR",
];
export type MoneyInputProps = Omit<
  ComponentPropsWithRef<"input">,
  | "size"
  | "value"
  | "defaultValue"
  | "onChange"
  | "type"
  | "step"
  | "min"
  | "max"
  | "children"
> & {
  label: string;
  value?: number | null;
  defaultValue?: number | null;
  onChange?: (
    value: number | null,
    details: { currency: string; major: number | null; formatted: string },
  ) => void;
  currency?: string;
  defaultCurrency?: string;
  currencies?: readonly string[];
  onCurrencyChange?: (v: string) => void;
  locale?: string;
  min?: number;
  max?: number;
  step?: number;
  precision?: number;
  minorUnits?: boolean;
  quickAdd?: readonly number[];
  size?: ControlSize;
  variant?: "outline" | "soft" | "surface";
  description?: ReactNode;
  error?: ReactNode;
  hideLabel?: boolean;
};
export function MoneyInput({
  label,
  value,
  defaultValue = null,
  onChange,
  currency,
  defaultCurrency,
  currencies = initialCurrencies,
  onCurrencyChange,
  locale = "en-US",
  min = -Infinity,
  max = Infinity,
  step = 1,
  precision,
  minorUnits,
  quickAdd,
  size = "md",
  variant,
  error,
  description,
  hideLabel,
  ref,
  id,
  className,
  name,
  onFocus,
  onBlur,
  onKeyDown,
  ...props
}: MoneyInputProps) {
  const [amount, set, input] = useControl<number | null, HTMLInputElement>(
    value,
    defaultValue,
    ref,
    {
      form: props.form,
      onReset: () => {
        input.current?.setCustomValidity("");
        swap(initialCurrency);
        type(null);
        invalid(false);
      },
    },
  );
  const options = useMemo(() => {
    const names = new Intl.DisplayNames(locale, { type: "currency" });
    return currencies.map((value) => {
      const symbol = new Intl.NumberFormat(locale, {
        style: "currency",
        currency: value,
        currencyDisplay: "narrowSymbol",
      })
        .formatToParts(1)
        .find((part) => part.type === "currency")?.value;
      return {
        value,
        label: value,
        meta: names.of(value),
        icon: (
          <span className={m.optionSymbol} aria-hidden>
            {symbol}
          </span>
        ),
      };
    });
  }, [currencies, locale]);
  const initialCurrency = defaultCurrency ?? currencies[0] ?? "USD";
  const [local, swap] = useState(initialCurrency),
    code = currency ?? local;
  const [draft, type] = useState<string | null>(null),
    [bad, invalid] = useState(false);
  const invalidMessage = "Enter a valid amount.";
  const { digits, symbol } = currencyFormat(locale, code, precision),
    factor = minorUnits ? 10 ** digits : 1,
    major = amount == null ? null : amount / factor;
  const number = (n: number, edit = false) =>
    new Intl.NumberFormat(locale, {
      useGrouping: !edit,
      minimumFractionDigits: edit ? 0 : digits,
      maximumFractionDigits: digits,
    }).format(n);
  function publish(n: number | null, cur = code) {
    const f = currencyFormat(locale, cur, precision);
    const total =
      n == null
        ? null
        : Number(Math.min(max, Math.max(min, n)).toFixed(f.digits));
    const v =
      total == null
        ? null
        : minorUnits
          ? Math.round(total * 10 ** f.digits)
          : total;
    set(v);
    onChange?.(v, {
      currency: cur,
      major: total,
      formatted: total == null ? "" : f.format.format(total),
    });
    return total;
  }
  function bump(delta: number, editing = false) {
    if (props.readOnly || props.disabled) return;
    const next = publish((major ?? 0) + delta);
    input.current?.setCustomValidity("");
    invalid(false);
    type(editing ? number(next!, true) : null);
  }
  return (
    <FormField
      id={id}
      className={m.amount}
      size={size}
      label={label}
      required={props.required}
      hideLabel={hideLabel}
      error={error || (bad ? invalidMessage : null)}
      description={description}
    >
      {(control) => (
        <>
          <div
            className={[ui.field, s.field].join(" ")}
            data-disabled={props.disabled}
            data-variant={variant}
          >
            <SmoothFace />
            <span
              aria-hidden
              key={code}
              className={[s.swap, m.symbol].join(" ")}
            >
              {symbol}
            </span>
            <div className={[s.area, s.flex].join(" ")}>
              <Input
                variant="inset"
                {...props}
                {...fieldProps(control, props)}
                data-nook-field={name}
                ref={input}
                inputMode="decimal"
                className={[m.input, className].join(" ")}
                data-rolling={draft == null && major != null}
                value={draft ?? (major == null ? "" : number(major))}
                onFocus={(e) => {
                  onFocus?.(e);
                  if (!props.readOnly && draft == null)
                    type(e.currentTarget.value);
                }}
                onBlur={(e) => {
                  onBlur?.(e);
                  if (draft != null) {
                    if (draft.trim() && parseAmount(draft, locale) == null) {
                      invalid(true);
                      return;
                    }
                    type(null);
                  }
                }}
                onChange={(e) => {
                  const v = e.target.value.trim() ? e.target.value : "";
                  type(v);
                  invalid(false);
                  const parsed = parseAmount(v, locale);
                  // Block submission of the previous hidden amount while an
                  // incomplete or malformed edit is on screen.
                  e.currentTarget.setCustomValidity(
                    parsed == null && v.trim() ? invalidMessage : "",
                  );
                  if (parsed != null || !v.trim()) publish(parsed);
                }}
                onInvalid={(e) => {
                  if (e.currentTarget.validity.customError) invalid(true);
                  props.onInvalid?.(e);
                }}
                onKeyDown={(e) => {
                  onKeyDown?.(e);
                  if (e.defaultPrevented || props.readOnly) return;
                  if (e.key === "Escape") {
                    e.preventDefault();
                    invalid(false);
                    e.currentTarget.setCustomValidity("");
                    type(major == null ? "" : number(major, true));
                    return;
                  }
                  if (["ArrowUp", "ArrowDown"].includes(e.key)) {
                    e.preventDefault();
                    bump(
                      step *
                        (e.key === "ArrowUp" ? 1 : -1) *
                        (e.shiftKey ? 10 : 1),
                      true,
                    );
                  }
                  if (e.key === "Enter") e.currentTarget.blur();
                }}
              />
              {draft == null && major != null && (
                <span className={m.mask} aria-hidden>
                  <RollingValue value={major} text={number(major)} />
                </span>
              )}
            </div>
            <span className={s.divider} />
            <div className={m.code}>
              <MorphSelect
                label="Currency"
                hideLabel
                variant="ghost"
                size="sm"
                panelWidth={274}
                align="end"
                searchable={currencies.length > 8}
                maxListHeight={296}
                value={code}
                items={options}
                renderValue={(option) => option.label}
                disabled={
                  props.disabled || props.readOnly || currencies.length < 2
                }
                onChange={(v) => {
                  swap(v);
                  onCurrencyChange?.(v);
                  publish(major, v);
                  input.current?.setCustomValidity("");
                  type(null);
                  invalid(false);
                }}
              />
            </div>
            {name && (
              <input
                type="hidden"
                form={props.form}
                name={name}
                disabled={props.disabled}
                value={amount ?? ""}
              />
            )}
          </div>
          {!!quickAdd?.length && (
            <div className={s.buttons}>
              {quickAdd.map((n) => (
                <Button
                  key={n}
                  size="sm"
                  variant="secondary"
                  disabled={
                    props.disabled ||
                    props.readOnly ||
                    (n > 0 ? (major ?? 0) >= max : (major ?? 0) <= min)
                  }
                  onClick={() => bump(n)}
                >
                  {n > 0 ? "+" : ""}
                  {n}
                </Button>
              ))}
            </div>
          )}
        </>
      )}
    </FormField>
  );
}
