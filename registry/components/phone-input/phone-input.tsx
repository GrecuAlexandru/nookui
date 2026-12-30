"use client";
import { Input } from "../../primitives/input/input";
import { useControl } from "../../foundation/use-control";
import { SmoothFace } from "../../foundation/smooth-face";
import ui from "../../foundation/surface.module.css";
import s from "../../foundation/editing.module.css";
import type { ControlSize } from "../../foundation/field";
import "../../foundation/tokens.css";
import { FormField, fieldProps } from "../../primitives/form-field/form-field";
import {
  useLayoutEffect,
  useState,
  type ComponentPropsWithRef,
  type ReactNode,
} from "react";
import { MorphSelect } from "../../primitives/morph-select/morph-select";
import m from "./phone-input.module.css";
import {
  phoneCountries,
  parsePhoneNumber,
  formatNational,
  type PhoneCountry,
} from "./phone";
export {
  phoneCountries,
  parsePhoneNumber,
  formatNational,
  type PhoneCountry,
} from "./phone";
// Regional indicator pairs are text, so custom ISO countries work offline.
function CountryFlag({ iso }: { iso: string }) {
  if (!/^[a-z]{2}$/i.test(iso)) return null;
  const symbols = Array.from(iso.toUpperCase(), (letter) =>
    String.fromCodePoint(0x1f1e6 + letter.charCodeAt(0) - 65),
  );
  return (
    <span aria-hidden className={m.flag}>
      {symbols.join("")}
    </span>
  );
}
export type PhoneInputProps = Omit<
  ComponentPropsWithRef<"input">,
  "type" | "value" | "defaultValue" | "onChange" | "size" | "children"
> & {
  label: string;
  value?: string;
  defaultValue?: string;
  onChange?: (
    value: string,
    details: ReturnType<typeof parsePhoneNumber>,
  ) => void;
  country?: string;
  defaultCountry?: string;
  countries?: readonly (string | PhoneCountry)[];
  preferredCountries?: readonly string[];
  onCountryChange?: (iso: string) => void;
  size?: ControlSize;
  description?: ReactNode;
  error?: ReactNode;
  validate?: boolean;
  variant?: "outline" | "soft" | "surface";
  hideLabel?: boolean;
  showDial?: boolean;
};
export function PhoneInput({
  label,
  value,
  defaultValue = "",
  onChange,
  country,
  defaultCountry = "US",
  countries = phoneCountries,
  preferredCountries = [],
  onCountryChange,
  size = "md",
  description,
  error,
  validate = true,
  variant,
  hideLabel,
  showDial = true,
  id,
  name,
  ref,
  className,
  onBlur,
  placeholder,
  ...props
}: PhoneInputProps) {
  const pool = countries.flatMap((c) =>
    typeof c === "string" ? phoneCountries.filter((p) => p.iso === c) : [c],
  );
  const [raw, set, input] = useControl<string, HTMLInputElement>(
    value,
    defaultValue,
    ref,
    {
      form: props.form,
      onReset: () => {
        select(defaultCountry);
        touch(false);
      },
    },
  );
  const [iso, select] = useState(defaultCountry),
    [touched, touch] = useState(false);
  const parsed = parsePhoneNumber(raw, pool, country ?? iso),
    entry = pool.find((c) => c.iso === country) ?? parsed.country;
  const problem =
    validate && parsed.status !== "empty" && !parsed.valid
      ? parsed.status === "unknown"
        ? "Choose a supported country."
        : parsed.status === "too-long"
          ? "Number is too long."
          : "Enter the complete number."
      : "";
  const invalid = error || (touched && problem);
  useLayoutEffect(() => {
    input.current?.setCustomValidity(problem);
  }, [input, problem]);
  const options = pool
    .map((c) => ({
      value: c.iso,
      label: c.name,
      icon: <CountryFlag iso={c.iso} />,
      meta: "+" + c.dial,
      group: preferredCountries.length
        ? preferredCountries.includes(c.iso)
          ? "Preferred"
          : "Countries"
        : undefined,
    }))
    .sort(
      (a, b) =>
        Number(b.group === "Preferred") - Number(a.group === "Preferred"),
    );
  function update(text: string, next = entry.iso) {
    const result = parsePhoneNumber(text, pool, next);
    select(result.country.iso);
    if (result.country.iso !== entry.iso) {
      onCountryChange?.(result.country.iso);
    }
    set(result.value);
    onChange?.(result.value, result);
  }
  return (
    <FormField
      id={id}
      label={label}
      hideLabel={hideLabel}
      required={props.required}
      description={description}
      error={invalid}
      size={size}
    >
      {(control) => (
        <div
          className={[ui.field, s.field].join(" ")}
          data-variant={variant}
          data-disabled={props.disabled}
        >
          <SmoothFace />
          <div className={m.prefix}>
            <MorphSelect
              label="Country code"
              hideLabel
              size="sm"
              variant="ghost"
              disabled={props.disabled || props.readOnly || pool.length <= 1}
              value={entry.iso}
              items={options}
              searchable
              searchPlaceholder="Search countries"
              panelWidth={268}
              renderValue={() => (
                <span className={s.row}>
                  <CountryFlag iso={entry.iso} />
                  {entry.iso}
                  {showDial ? " +" + entry.dial : ""}
                </span>
              )}
              onChange={(v) => {
                update(parsed.national, v);
                touch(false);
              }}
            />
          </div>
          <span className={s.divider} />
          <Input
            variant="inset"
            autoComplete="tel"
            {...props}
            {...fieldProps(control, props)}
            data-nook-field={name}
            ref={input}
            type="tel"
            inputMode="tel"
            className={[s.digits, className].join(" ")}
            value={parsed.status === "unknown" ? raw : parsed.formatted}
            placeholder={
              placeholder ??
              formatNational(
                "0".repeat(entry.groups.reduce((a, b) => a + b, 0)),
                entry,
              )
            }
            onInvalid={(e) => {
              props.onInvalid?.(e);
              touch(true);
            }}
            onBlur={(e) => {
              touch(true);
              onBlur?.(e);
            }}
            onChange={(e) => {
              const el = e.currentTarget,
                text = el.value,
                before = text
                  .slice(0, el.selectionStart ?? text.length)
                  .replace(/\D/g, "").length;
              update(text);
              if (!text.startsWith("+") && el.selectionStart !== text.length)
                requestAnimationFrame(() => {
                  if (input.current !== el) return;
                  let i = 0,
                    k = 0;
                  while (i < el.value.length && k < before) {
                    if (/\d/.test(el.value[i]!)) k++;
                    i++;
                  }
                  el.setSelectionRange(i, i);
                });
            }}
          />
          {name && (
            <input
              type="hidden"
              form={props.form}
              name={name}
              disabled={props.disabled}
              value={parsed.value}
            />
          )}
        </div>
      )}
    </FormField>
  );
}
