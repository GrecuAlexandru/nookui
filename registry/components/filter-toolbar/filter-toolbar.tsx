"use client";
import "../../foundation/tokens.css";
import { type ComponentPropsWithRef, useRef, useState } from "react";
import { type ControlSize } from "../../foundation/field";
import s from "./filter-toolbar.module.css";
import w from "../../foundation/workflow.module.css";
import { Popover } from "../../primitives/popover/popover";
import { Button } from "../../primitives/button/button";
import { Checkbox } from "../../primitives/checkbox/checkbox";
import { Input } from "../../primitives/input/input";
import { SearchFrame } from "../../foundation/feedback";
import { HugeiconsIcon } from "@hugeicons/react";
import { FilterHorizontalIcon, Cancel01Icon } from "@hugeicons/core-free-icons";
export type FilterField = {
  id: string;
  label: string;
  multiple?: boolean;
  options: readonly {
    id: string;
    label: string;
    disabled?: boolean;
    count?: number;
  }[];
};
export type ActiveFilter = { field: string; option: string };
export function toggleFilter(
  current: readonly ActiveFilter[],
  field: FilterField,
  option: string,
): ActiveFilter[] {
  const matches = (a: ActiveFilter) =>
    a.field === field.id && a.option === option;
  if (current.some(matches)) return current.filter((a) => !matches(a));
  return [
    ...current.filter((a) => field.multiple || a.field !== field.id),
    { field: field.id, option },
  ];
}
export type FilterToolbarProps = Omit<
  ComponentPropsWithRef<"div">,
  "onChange" | "defaultValue"
> & {
  fields: readonly FilterField[];
  value?: readonly ActiveFilter[];
  defaultValue?: readonly ActiveFilter[];
  onChange?: (value: ActiveFilter[]) => void;
  label?: string;
  addLabel?: string;
  clearLabel?: string;
  size?: ControlSize;
  disabled?: boolean;
  searchable?: boolean;
  variant?: "soft" | "outline";
  clearable?: boolean;
};
export function FilterToolbar({
  fields,
  value,
  defaultValue = [],
  onChange,
  label = "Active filters",
  addLabel = "Filter",
  clearLabel = "Clear all",
  size = "md",
  disabled,
  searchable = true,
  variant = "soft",
  clearable = true,
  className,
  children,
  ...props
}: FilterToolbarProps) {
  const [local, set] = useState(defaultValue),
    [query, search] = useState(""),
    [open, show] = useState(false),
    trigger = useRef<HTMLButtonElement>(null),
    current = value ?? local;
  const visible = fields
    .map((f) => ({
      ...f,
      options: f.options.filter((o) =>
        (f.label + " " + o.label)
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
      ),
    }))
    .filter((f) => f.options.length);
  function update(next: ActiveFilter[], restore = false) {
    set(next);
    onChange?.(next);
    if (restore) trigger.current?.focus({ preventScroll: true });
  }
  return (
    <div
      {...props}
      className={[w.root, w.tools, s.bar, className].join(" ")}
      data-size={size}
      role="group"
      aria-label={label}
    >
      <Popover
        size={size}
        align="start"
        label={addLabel}
        open={open && !disabled}
        onOpenChange={(v) => {
          show(v);
          search("");
        }}
        className={s.panel}
        trigger={
          <Button
            disabled={disabled || !fields.length}
            ref={trigger}
            size={size}
            variant="secondary"
          >
            <HugeiconsIcon icon={FilterHorizontalIcon} />
            {addLabel}
          </Button>
        }
      >
        {searchable && (
          <SearchFrame filled={!!query}>
            <Input
              aria-label="Find a filter"
              type="search"
              placeholder="Find a filter…"
              value={query}
              size="sm"
              onChange={(event) => search(event.target.value)}
            />
          </SearchFrame>
        )}
        <div data-nook-scroll="" className={s.fields}>
          {visible.map((f) => (
            <fieldset key={f.id}>
              <legend>{f.label}</legend>
              {f.options.map((o) => (
                <div key={o.id} className={w.line}>
                  <Checkbox
                    size={size === "lg" ? "md" : "sm"}
                    label={o.label}
                    disabled={o.disabled}
                    checked={current.some(
                      (a) => a.field === f.id && a.option === o.id,
                    )}
                    onChange={() => {
                      update(toggleFilter(current, f, o.id));
                      if (!f.multiple) {
                        show(false);
                        search("");
                      }
                    }}
                  />
                  {o.count !== undefined && (
                    <span className={w.time}>{o.count}</span>
                  )}
                </div>
              ))}
            </fieldset>
          ))}
          {!visible.length && (
            <div role="status" className={w.empty}>
              No matching filters
            </div>
          )}
        </div>
      </Popover>
      {current.map((a) => {
        const f = fields.find((f) => f.id === a.field),
          o = f?.options.find((o) => o.id === a.option);
        if (!f || !o) return null;
        return (
          <Button
            size={size}
            key={JSON.stringify([a.field, a.option])}
            className={[s.chip, w.swap].join(" ")}
            disabled={disabled}
            variant={variant}
            aria-label={"Remove " + f.label + " " + o.label}
            onClick={() =>
              update(
                current.filter((b) => b !== a),
                true,
              )
            }
          >
            <span>{f.label}</span>
            {o.label}
            <HugeiconsIcon icon={Cancel01Icon} />
          </Button>
        );
      })}
      {!!current.length && clearable && (
        <Button
          disabled={disabled}
          size={size}
          className={s.clear}
          variant="ghost"
          onClick={() => update([], true)}
        >
          {clearLabel}
        </Button>
      )}
      {children}
    </div>
  );
}
