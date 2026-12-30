"use client";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowRight02Icon } from "@hugeicons/core-free-icons";
import { useId, type ComponentPropsWithRef } from "react";
import { Button } from "../../primitives/button/button";
import { Checkbox } from "../../primitives/checkbox/checkbox";
import { useControl } from "../../foundation/use-control";
import type { ControlSize } from "../../foundation/field";
import ui from "../../foundation/surface.module.css";
import "../../foundation/tokens.css";
import { differences, ordered, type FieldChange } from "./model";
import s from "./change-review.module.css";
export type { FieldChange } from "./model";
export type ChangeReviewProps = Omit<
  ComponentPropsWithRef<"div">,
  "defaultValue" | "onChange" | "children"
> & {
  changes: readonly FieldChange[];
  value?: readonly string[];
  defaultValue?: readonly string[];
  onChange?: (value: string[]) => void;
  label?: string;
  name?: string;
  size?: ControlSize;
  disabled?: boolean;
  readOnly?: boolean;
};
export function ChangeReview({
  changes,
  value,
  defaultValue,
  onChange,
  label = "Review changes",
  name,
  size = "md",
  disabled,
  readOnly,
  ref,
  className = "",
  ...props
}: ChangeReviewProps) {
  const rows = differences(changes);
  const ids = rows.map((c) => c.id);
  const [raw, set, node] = useControl(value, defaultValue ?? ids, ref);
  const selected = ordered(ids, raw),
    kept = new Set(selected);
  const id = useId();
  const blocked = disabled || readOnly;
  function update(next: readonly string[]) {
    if (blocked) return;
    const result = ordered(ids, next);
    if (
      selected.length === result.length &&
      selected.every((key, index) => key === result[index])
    )
      return;
    set(result);
    onChange?.(result);
  }
  return (
    <div
      {...props}
      className={[ui.stack, s.root, className].join(" ")}
      ref={node}
      role="group"
      aria-label={props["aria-label"] ?? label}
      data-size={size}
      data-readonly={readOnly && !disabled}
    >
      <div className={s.line}>
        <strong>{label}</strong>
        <output>
          {rows.length
            ? selected.length + " of " + rows.length + " kept"
            : "No changes"}
        </output>
      </div>
      {rows.length > 0 && (
        <>
          <div className={s.list}>
            {rows.map((row, i) => {
              const checked = kept.has(row.id);
              const before = row.before || "Empty",
                after = row.after || "Empty";
              return (
                <Checkbox
                  key={row.id}
                  rootClassName={s.row}
                  size={size}
                  aria-label={row.label}
                  aria-describedby={id + i}
                  checked={checked}
                  disabled={blocked}
                  onChange={(e) =>
                    update(
                      e.target.checked
                        ? [...selected, row.id]
                        : selected.filter((key) => key !== row.id),
                    )
                  }
                  label={
                    <span
                      className={s.change}
                      data-long={
                        row.label.length > 7 ||
                        Math.max(before.length, after.length) > 5
                      }
                    >
                      <span>{row.label}</span>
                      <span aria-hidden className={s.pair} dir="ltr">
                        <bdi data-chosen={!checked}>{before}</bdi>
                        <HugeiconsIcon
                          icon={ArrowRight02Icon}
                          size={16}
                          strokeWidth={2}
                          aria-hidden
                        />
                        <bdi data-chosen={checked}>{after}</bdi>
                      </span>
                      <span className={s.description} id={id + i}>
                        Original {before}. Proposed {after}. Check to keep the
                        proposal.
                      </span>
                    </span>
                  }
                />
              );
            })}
          </div>
          <div className={s.actions}>
            <Button
              variant="outline"
              size="sm"
              disabled={blocked}
              aria-disabled={selected.length === ids.length}
              onClick={() => update(ids)}
            >
              Keep all
            </Button>
            <Button
              variant="ghost"
              size="sm"
              disabled={blocked}
              aria-disabled={selected.length === 0}
              onClick={() => update([])}
            >
              Revert all
            </Button>
          </div>
          {name &&
            selected.map((key) => (
              <input
                type="hidden"
                name={name}
                value={key}
                key={key}
                disabled={disabled}
              />
            ))}
        </>
      )}
    </div>
  );
}
