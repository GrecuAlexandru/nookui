"use client";
import { useId, useState, type ComponentPropsWithRef } from "react";
import { motion } from "motion/react";
import { useReducedMotion, transitionFor } from "../../foundation/motion";
import { Button } from "../../primitives/button/button";
import { Checkbox } from "../../primitives/checkbox/checkbox";
import { Input } from "../../primitives/input/input";
import { useControl } from "../../foundation/use-control";
import { SmoothFace } from "../../foundation/smooth-face";
import type { ControlSize } from "../../foundation/field";
import ui from "../../foundation/surface.module.css";
import "../../foundation/tokens.css";
import { distinct, move, type TransferOption } from "./model";
import s from "./transfer-list.module.css";
export type { TransferOption } from "./model";
export type TransferListProps = Omit<
  ComponentPropsWithRef<"div">,
  "defaultValue" | "onChange" | "children"
> & {
  options: readonly TransferOption[];
  value?: readonly string[];
  defaultValue?: readonly string[];
  onChange?: (value: string[]) => void;
  label?: string;
  name?: string;
  size?: ControlSize;
  disabled?: boolean;
  readOnly?: boolean;
};
type Side = "available" | "included";
const blank = { available: "", included: "" };
export function TransferList({
  options,
  value,
  defaultValue = [],
  onChange,
  label = "Transfer list",
  name,
  size = "md",
  disabled,
  readOnly,
  ref,
  className = "",
  ...props
}: TransferListProps) {
  const [query, filter] = useState(blank);
  const [pending, mark] = useState(new Map<string, Side>());
  const [arrival, setArrival] = useState<{
    side: Side;
    ids: Set<string>;
  } | null>(null);
  const [announcement, announce] = useState("");
  const [raw, set, node] = useControl(value, defaultValue, ref, {
    onReset: () => {
      mark(new Map());
      setArrival(null);
      filter(blank);
      announce("");
    },
  });
  const items = distinct(options);
  const included = new Set(raw);
  // In controlled mode an attempted transfer may be rejected or delayed.
  // Retire each mark only once its item has actually changed sides.
  if (value !== undefined && pending.size) {
    const remaining = new Map<string, Side>();
    for (const item of items) {
      const side = pending.get(item.value);
      if (
        side &&
        !item.disabled &&
        included.has(item.value) === (side === "included")
      )
        remaining.set(item.value, side);
    }
    if (remaining.size !== pending.size) mark(remaining);
  }
  const blocked = disabled || readOnly;
  const prefix = useId();
  const reduced = useReducedMotion();
  // A motion preference change must not replay an earlier transfer.
  if (reduced && arrival) setArrival(null);
  function panel(side: Side) {
    const adding = side === "available";
    const title = adding ? "Available" : "Included";
    const pool = items.filter((o) => included.has(o.value) !== adding);
    const selected = new Set(
      pool
        .filter((o) => !o.disabled && pending.get(o.value) === side)
        .map((o) => o.value),
    );
    const term = query[side].trim().toLowerCase();
    const rows = pool.filter((o) => o.label.toLowerCase().includes(term));
    const scrolling = rows.length > 6;
    // A scrollport clips a shared row crossing its edge. Keep its arrival
    // surface local and animate the surrounding rows in place instead.
    const shareRows = !reduced && !scrolling;
    const hidden =
      selected.size - rows.filter((o) => selected.has(o.value)).length;
    const hint = prefix + side;
    function transfer() {
      if (blocked || !selected.size) return;
      const next = move(items, included, selected, adding);
      if (!reduced)
        setArrival({
          side: adding ? "included" : "available",
          ids: new Set(
            rows.filter((o) => selected.has(o.value)).map((o) => o.value),
          ),
        });
      if (value !== undefined) {
        onChange?.(next);
        return;
      }
      const rest = new Map(pending);
      for (const id of selected) rest.delete(id);
      mark(rest);
      set(next);
      onChange?.(next);
      announce(
        (adding ? "Added " : "Removed ") +
          selected.size +
          ". " +
          next.length +
          " included.",
      );
    }
    return (
      <div role="group" aria-label={title} className={s.panel}>
        <SmoothFace radius={14} />
        <div className={s.title}>
          <strong>{title}</strong>
          <span>{pool.length}</span>
        </div>
        <Input
          type="search"
          aria-label={"Search " + side}
          size="sm"
          placeholder="Search"
          disabled={disabled}
          value={query[side]}
          onChange={(event) => {
            setArrival(null);
            filter({ ...query, [side]: event.currentTarget.value });
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.nativeEvent.isComposing)
              e.preventDefault();
          }}
        />
        <motion.div
          data-nook-scroll=""
          layoutScroll
          className={s.list}
          data-scroll={scrolling}
          data-transfer-options=""
          style={{
            minHeight:
              "calc(" +
              Math.min(
                6.5,
                Math.max(1, Math.min(4, items.length), pool.length),
              ) +
              " * var(--option-height) + 6px)",
          }}
        >
          {rows.length === 0 && (
            <span className={s.empty}>
              {term ? "No matches" : adding ? "All included" : "None included"}
            </span>
          )}
          {rows.map((o) => {
            const arriving = arrival?.side === side && arrival.ids.has(o.value);
            return (
              <motion.div
                key={o.value}
                layout={reduced ? false : "position"}
                layoutId={shareRows ? prefix + "-" + o.value : undefined}
                transition={transitionFor(
                  arriving ? "toggle" : "layout",
                  reduced,
                )}
                data-arriving={arriving}
                className={s.row}
              >
                <Checkbox
                  label={o.label}
                  rootClassName={s.option}
                  data-fixed={o.disabled}
                  disabled={blocked || o.disabled}
                  size={size}
                  checked={selected.has(o.value)}
                  onChange={(e) => {
                    const next = new Map(pending);
                    if (e.target.checked) next.set(o.value, side);
                    else next.delete(o.value);
                    mark(next);
                  }}
                />
              </motion.div>
            );
          })}
        </motion.div>
        <div className={s.footer}>
          <Button
            variant="outline"
            aria-label={adding ? "Add selected" : "Remove selected"}
            size="sm"
            aria-describedby={hint}
            aria-disabled={!selected.size}
            disabled={blocked}
            onClick={transfer}
          >
            {adding ? "Add" : "Remove"}
            {selected.size ? " (" + selected.size + ")" : ""}
          </Button>
          <span id={hint}>
            <span className={s.status}>
              {selected.size + " selected" + (hidden ? ", " : "")}
            </span>
            {hidden ? hidden + " hidden" : ""}
          </span>
        </div>
      </div>
    );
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
      <div className={s.panels}>
        {panel("available")}
        {panel("included")}
      </div>
      <span className={s.status} role="status">
        {value === undefined
          ? announcement
          : items.filter((o) => included.has(o.value)).length + " included."}
      </span>
      {name &&
        items
          .filter((o) => included.has(o.value))
          .map((o) => (
            <input
              key={o.value}
              type="hidden"
              name={name}
              value={o.value}
              disabled={disabled}
            />
          ))}
    </div>
  );
}
