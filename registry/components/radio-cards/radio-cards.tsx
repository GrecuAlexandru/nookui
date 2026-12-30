"use client";
import {
  RadioGroup,
  type RadioGroupProps,
  type RadioOption,
} from "../../primitives/radio-group/radio-group";
import type { CSSProperties, ReactNode } from "react";
import s from "./radio-cards.module.css";
export type RadioCardsProps = Omit<
  RadioGroupProps,
  "variant" | "options" | "orientation"
> & {
  options: readonly (RadioOption & {
    meta?: ReactNode;
    disabledReason?: ReactNode;
  })[];
  layout?: "list" | "grid";
  minColumnWidth?: number;
};
export function RadioCards({
  layout = "list",
  minColumnWidth = 144,
  options,
  className,
  style,
  ...props
}: RadioCardsProps) {
  return (
    <RadioGroup
      {...props}
      variant="card"
      data-layout={layout}
      className={[s.cards, className].join(" ")}
      style={
        {
          ...style,
          "--column": Math.max(80, minColumnWidth) + "px",
        } as CSSProperties
      }
      options={options.map((o) => ({
        ...o,
        label: (
          <span className={s.label}>
            {o.label}
            {o.meta && <small>{o.meta}</small>}
          </span>
        ),
        description:
          o.disabled && o.disabledReason ? o.disabledReason : o.description,
      }))}
    />
  );
}
