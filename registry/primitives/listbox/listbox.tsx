"use client";
import { useId, type ReactNode, type ComponentPropsWithRef } from "react";
import {
  ListBox,
  ListBoxItem,
  ListBoxSection,
  Header,
} from "react-aria-components";
import { SelectionTick } from "../../foundation/selection-menu";
import "../../foundation/tokens.css";
import { Feedback } from "../../foundation/feedback";
import { SmoothFace } from "../../foundation/smooth-face";
import type { ControlSize } from "../../foundation/field";
import { useControl } from "../../foundation/use-control";
import ui from "../../foundation/surface.module.css";
import s from "./listbox.module.css";
export type ListboxOption = {
  value: string;
  label: string;
  description?: ReactNode;
  icon?: ReactNode;
  disabled?: boolean;
  group?: string;
};
type Selection<T> = {
  value?: T;
  defaultValue?: T;
  onChange?: (value: T) => void;
};
export type ListboxProps = Omit<
  ComponentPropsWithRef<"div">,
  "children" | "onChange" | "defaultValue" | "value"
> & {
  label: string;
  options: readonly ListboxOption[];
  name?: string;
  size?: ControlSize;
  variant?: "plain" | "outline" | "soft";
  orientation?: "horizontal" | "vertical";
  description?: ReactNode;
  error?: ReactNode;
  disabled?: boolean;
  readOnly?: boolean;
  loading?: boolean;
  emptyMessage?: ReactNode;
  action?: ReactNode;
  disallowEmptySelection?: boolean;
  renderOption?: (option: ListboxOption, selected: boolean) => ReactNode;
} & (
    | ({ multiple?: false } & Selection<string | null>)
    | ({ multiple: true } & Selection<string[]>)
  );
export function Listbox({
  size = "md",
  variant = "outline",
  orientation = "vertical",
  label,
  name,
  options,
  ref,
  className,
  description,
  error,
  loading,
  emptyMessage = "No options",
  action,
  renderOption,
  disabled,
  readOnly,
  disallowEmptySelection,
  ...props
}: ListboxProps) {
  const { multiple, onChange, value, defaultValue, ...rest } = props;
  const [current, set, node] = useControl(
    value,
    defaultValue ?? (multiple ? [] : null),
    ref,
  );
  const keys = Array.isArray(current)
    ? current
    : current === null
      ? []
      : [current];
  const groups = new Map<string, ListboxOption[]>();
  for (const o of options) {
    const k = o.group ?? "";
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k)!.push(o);
  }
  const id = useId(),
    hint = error || description;
  const item = (o: ListboxOption) => (
    <ListBoxItem
      key={o.value}
      id={o.value}
      textValue={o.label}
      className={ui.option + " " + s.row}
      isDisabled={disabled || o.disabled}
    >
      {({ isSelected }) => (
        <>
          <SmoothFace radius={8} />
          {renderOption ? (
            renderOption(o, isSelected)
          ) : (
            <>
              {o.icon}
              <span className={s.copy}>
                {o.label}
                {o.description && <small>{o.description}</small>}
              </span>
            </>
          )}
          <SelectionTick className={s.check} />
        </>
      )}
    </ListBoxItem>
  );
  return (
    <div
      {...rest}
      className={[ui.stack, s.frame, className].filter(Boolean).join(" ")}
      ref={node}
      data-size={size}
    >
      <span id={id}>{label}</span>
      <div
        className={ui.box + " " + s.box}
        data-size={size}
        data-variant={variant}
        data-invalid={!!error}
      >
        <SmoothFace />
        <ListBox
          data-nook-scroll=""
          className={s.list}
          orientation={orientation}
          aria-labelledby={id}
          aria-describedby={hint ? id + "-hint" : undefined}
          render={(listProps) => (
            <div
              {...listProps}
              aria-readonly={readOnly}
              aria-disabled={disabled}
              aria-invalid={!!error}
              aria-busy={loading}
            />
          )}
          selectedKeys={keys}
          selectionMode={multiple ? "multiple" : "single"}
          disallowEmptySelection={disallowEmptySelection}
          onSelectionChange={(selection) => {
            if (disabled || readOnly || loading) return;
            const selected =
              selection === "all"
                ? options.filter((o) => !o.disabled).map((o) => o.value)
                : Array.from(selection, String);
            if (multiple) {
              set(selected);
              onChange?.(selected);
            } else {
              set(selected[0] ?? null);
              onChange?.(selected[0] ?? null);
            }
          }}
          renderEmptyState={() => (
            <span className={s.empty} role="status">
              {loading ? "Loading…" : emptyMessage}
            </span>
          )}
        >
          {loading
            ? []
            : [...groups].flatMap(([group, items]) =>
                group
                  ? [
                      <ListBoxSection key={group} id={"heading-" + group}>
                        <Header className={s.heading}>{group}</Header>
                        {items.map(item)}
                      </ListBoxSection>,
                    ]
                  : items.map(item),
              )}
        </ListBox>
      </div>
      {action}
      {name &&
        keys.map((key) => (
          <input
            key={key}
            type="hidden"
            name={name}
            value={key}
            disabled={disabled || loading}
          />
        ))}
      <Feedback error={error}>
        {hint && (
          <span
            id={id + "-hint"}
            role={error ? "alert" : undefined}
            className={error ? ui.error : ui.hint}
          >
            {hint}
          </span>
        )}
      </Feedback>
    </div>
  );
}
