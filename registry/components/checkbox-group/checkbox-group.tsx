"use client";
import { useLayoutEffect, useRef, type ReactNode } from "react";
import {
  Checkbox,
  type CheckboxProps,
} from "../../primitives/checkbox/checkbox";
import {
  Fieldset,
  type FieldsetProps,
} from "../../primitives/fieldset/fieldset";
import { useControl } from "../../foundation/use-control";
import { groupSelection } from "./model";
import s from "./checkbox-group.module.css";
export type CheckboxOption = {
  value: string;
  label: ReactNode;
  description?: ReactNode;
  disabled?: boolean;
};
export type CheckboxGroupProps = Omit<
  FieldsetProps,
  "children" | "onChange" | "defaultValue" | "value"
> & {
  options: readonly CheckboxOption[];
  value?: readonly string[];
  defaultValue?: readonly string[];
  onChange?: (values: string[]) => void;
  min?: number;
  max?: number;
  readOnly?: boolean;
  selectAll?: ReactNode;
  emptyMessage?: ReactNode;
  optionVariant?: CheckboxProps["variant"];
  shape?: CheckboxProps["shape"];
  placement?: CheckboxProps["placement"];
};
export function CheckboxGroup({
  options,
  value,
  defaultValue = [],
  onChange,
  ref,
  readOnly,
  min = 0,
  max = Infinity,
  selectAll,
  optionVariant,
  shape,
  placement,
  name,
  emptyMessage = "No options",
  ...props
}: CheckboxGroupProps) {
  const [ids, set, group] = useControl(value, defaultValue, ref);
  const first = useRef<HTMLInputElement>(null);
  const available = options.filter((o) => !o.disabled).map((o) => o.value);
  const { all, mixed, next, blocked } = groupSelection(ids, available, max);
  const count = options.filter(
    (o) => !o.disabled && ids.includes(o.value),
  ).length;
  const firstValue = available[0];
  const limit = ids.length >= max;
  useLayoutEffect(() => {
    const node = first.current;
    node?.setCustomValidity(
      count < min
        ? "Select at least " + min + (min === 1 ? " option." : " options.")
        : count > max
          ? "Select at most " + max + " options."
          : "",
    );
    return () => node?.setCustomValidity("");
  }, [count, min, max, firstValue]);
  const common = {
    size: props.size,
    shape,
    placement,
    readOnly,
    "aria-readonly": readOnly,
    onClick: readOnly ? (e: React.MouseEvent) => e.preventDefault() : undefined,
  };
  function change(values: string[]) {
    if (!readOnly) {
      set(values);
      onChange?.(values);
    }
  }
  return (
    <Fieldset {...props} ref={group}>
      {selectAll && (
        <Checkbox
          {...common}
          label={selectAll}
          rootClassName={s.all}
          disabled={props.disabled || blocked}
          checked={all}
          indeterminate={mixed}
          onChange={() => change(next)}
        />
      )}
      {!options.length && (
        <span role="status" className={s.empty}>
          {emptyMessage}
        </span>
      )}
      {options.map((o) => {
        const checked = ids.includes(o.value);
        return (
          <Checkbox
            {...common}
            {...o}
            key={o.value}
            name={name}
            ref={o.value === available[0] ? first : undefined}
            variant={optionVariant}
            checked={checked}
            disabled={props.disabled || o.disabled || (!checked && limit)}
            aria-invalid={!!props.error}
            onChange={() =>
              change(
                checked
                  ? ids.filter((id) => id !== o.value)
                  : [...ids, o.value],
              )
            }
          />
        );
      })}
    </Fieldset>
  );
}
