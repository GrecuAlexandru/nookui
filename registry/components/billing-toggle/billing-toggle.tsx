"use client";
import {
  SegmentedControl,
  type SegmentedControlProps,
} from "../../primitives/segmented-control/segmented-control";
import {
  AnimatedCounter,
  type AnimatedCounterProps,
} from "../../primitives/animated-counter/animated-counter";
import { useControl } from "../../foundation/use-control";
import { type ReactNode } from "react";
import s from "./billing-toggle.module.css";
export type BillingPeriod = {
  value: string;
  label: string;
  badge?: ReactNode;
  activeBadge?: ReactNode;
  disabled?: boolean;
};
export type BillingToggleProps = Omit<
  Extract<SegmentedControlProps, { multiple?: false }>,
  "options" | "label" | "multiple" | "iconOnly"
> & { label?: string; options?: readonly BillingPeriod[] };
const periods: BillingPeriod[] = [
  { value: "monthly", label: "Monthly" },
  { value: "yearly", label: "Yearly" },
];
export function BillingToggle({
  label = "Billing period",
  options = periods,
  value,
  defaultValue = options.find((o) => !o.disabled)?.value,
  onChange,
  ref,
  ...props
}: BillingToggleProps) {
  const [selected, set, node] = useControl<string, HTMLDivElement>(
    value,
    defaultValue ?? "",
    ref,
  );
  return (
    <SegmentedControl
      {...props}
      label={label}
      value={selected}
      ref={node}
      onChange={(v) => {
        set(v);
        onChange?.(v);
      }}
      options={options.map((o) => {
        const active = o.value === selected,
          badge = active ? (o.activeBadge ?? o.badge) : o.badge;
        return {
          value: o.value,
          label: o.label,
          disabled: o.disabled,
          count:
            badge != null ? (
              <span key={String(active)} className={s.badge}>
                {badge}
              </span>
            ) : undefined,
        };
      })}
    />
  );
}
export type BillingPriceProps = Omit<AnimatedCounterProps, "value"> & {
  amount: number;
  currency?: string;
  period?: string;
  was?: number;
  decimals?: number;
};
export function BillingPrice({
  amount,
  currency = "USD",
  locale = "en-US",
  decimals = 0,
  period,
  was,
  formatOptions,
  ...props
}: BillingPriceProps) {
  const format: Intl.NumberFormatOptions = {
    style: "currency",
    currency,
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
    ...formatOptions,
  };
  return (
    <span className={s.price}>
      {was != null && (
        <del>{new Intl.NumberFormat(locale, format).format(was)}</del>
      )}
      <AnimatedCounter
        {...props}
        value={amount}
        locale={locale}
        formatOptions={format}
      />
      {period && <span key={period}>{period}</span>}
    </span>
  );
}
