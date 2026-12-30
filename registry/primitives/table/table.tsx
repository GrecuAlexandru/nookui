"use client";
import { motion } from "motion/react";
import { IconMorph } from "../../foundation/icon-morph";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowUpDownIcon } from "@hugeicons/core-free-icons";
import { transitionFor, useReducedMotion } from "../../foundation/motion";
import "../../foundation/tokens.css";
import s from "./table.module.css";
import { CheckMark } from "../../foundation/check-mark";
import { Choice } from "../../foundation/choice";
import smooth from "../../foundation/smooth.module.css";
import { SmoothFace } from "../../foundation/smooth-face";
import { useControl } from "../../foundation/use-control";
import { type ControlSize } from "../../foundation/field";
import ui from "../../foundation/surface.module.css";
import { useRef, type ReactNode, type ComponentPropsWithRef } from "react";
export type Sort = { column: string; direction: "ascending" | "descending" };
export type Column<T> = {
  id: string;
  header: string;
  cell: (row: T) => ReactNode;
  compare?: (a: T, b: T) => number;
  align?: "start" | "center" | "end";
  width?: number | string;
};
export type TableProps<T> = Omit<
  ComponentPropsWithRef<"table">,
  "children" | "onChange"
> & {
  label: string;
  columns: readonly Column<T>[];
  rows: readonly T[];
  rowKey: (row: T) => string;
  size?: ControlSize;
  density?: "compact" | "regular" | "relaxed";
  animateRows?: boolean;
  rowClassName?: (row: T, index: number) => string | undefined;
  variant?: "plain" | "outline" | "striped" | "grid";
  sort?: Sort | null;
  defaultSort?: Sort | null;
  onSortChange?: (sort: Sort) => void;
  selectable?: boolean;
  selected?: string[];
  defaultSelected?: string[];
  onSelectionChange?: (ids: string[]) => void;
  emptyMessage?: ReactNode;
  loading?: boolean;
  sticky?: boolean;
  maxHeight?: number;
  footer?: ReactNode;
};
export function Table<T>({
  label,
  columns,
  rows,
  rowKey,
  size = "md",
  density = "regular",
  animateRows = true,
  rowClassName,
  variant = "outline",
  sort,
  defaultSort = null,
  onSortChange,
  selected,
  defaultSelected = [],
  onSelectionChange,
  selectable,
  emptyMessage = "No results",
  loading,
  sticky,
  maxHeight,
  footer,
  ref,
  ...props
}: TableProps<T>) {
  const reduced = useReducedMotion();
  const [order, orderBy, node] = useControl(sort, defaultSort, ref);
  const [ids, choose] = useControl(selected, defaultSelected, undefined);
  const cmp = columns.find((c) => c.id === order?.column)?.compare;
  const sorted = cmp
    ? [...rows].sort(
        (a, b) => (order?.direction === "ascending" ? 1 : -1) * cmp(a, b),
      )
    : rows;
  const anchor = useRef<string | null>(null);
  const selectedIds = new Set(ids);
  const all = !!rows.length && rows.every((r) => selectedIds.has(rowKey(r)));
  const mixed = !all && rows.some((r) => selectedIds.has(rowKey(r)));
  function select(index: number, range: boolean) {
    const id = rowKey(sorted[index]!);
    // Keep an identity, not a row number. Sorting can move the anchor.
    const from =
      range && anchor.current !== null
        ? sorted.findIndex((row) => rowKey(row) === anchor.current)
        : -1;
    const start = from < 0 ? index : from;
    if (from < 0) anchor.current = id;
    const next = new Set(ids);
    for (let i = Math.min(start, index); i <= Math.max(start, index); i++) {
      const key = rowKey(sorted[i]!);
      if (selectedIds.has(id)) next.delete(key);
      else next.add(key);
    }
    update([...next]);
  }
  function update(next: string[]) {
    choose(next);
    onSelectionChange?.(next);
  }
  return (
    <div
      className={ui.box + " " + s.frame}
      data-density={density}
      data-size={size}
      data-variant={variant}
    >
      {variant !== "plain" && <SmoothFace />}
      <div
        data-nook-scroll=""
        className={s.scroll + " " + smooth.clip}
        style={{ maxHeight }}
      >
        <table {...props} aria-label={label} aria-busy={loading} ref={node}>
          <thead data-sticky={sticky}>
            <tr>
              {selectable && (
                <th>
                  <Choice
                    kind="checkbox"
                    size={size}
                    aria-label="Select all rows"
                    checked={all}
                    ref={(el) => {
                      if (el) el.indeterminate = mixed;
                    }}
                    disabled={loading || !rows.length}
                    onChange={() => {
                      anchor.current = null;
                      const visible = new Set(rows.map(rowKey));
                      update(
                        all
                          ? ids.filter((id) => !visible.has(id))
                          : [...new Set([...ids, ...visible])],
                      );
                    }}
                  >
                    <CheckMark indeterminate={mixed} />
                  </Choice>
                </th>
              )}
              {columns.map((c) => {
                const direction =
                  order?.column === c.id ? order.direction : undefined;
                return (
                  <th
                    key={c.id}
                    scope="col"
                    style={{ textAlign: c.align, width: c.width }}
                    aria-sort={direction}
                  >
                    {c.compare ? (
                      <button
                        className={ui.action + " " + s.sort}
                        type="button"
                        onClick={() => {
                          const next: Sort = {
                            column: c.id,
                            direction:
                              direction === "ascending"
                                ? "descending"
                                : "ascending",
                          };
                          orderBy(next);
                          onSortChange?.(next);
                        }}
                      >
                        <SmoothFace radius={6} />
                        {c.header}
                        {direction ? (
                          <IconMorph
                            name="chevron"
                            active={direction === "ascending"}
                            size={14}
                            className={s.arrows}
                          />
                        ) : (
                          <HugeiconsIcon
                            aria-hidden
                            icon={ArrowUpDownIcon}
                            size={14}
                            className={s.arrows}
                          />
                        )}
                      </button>
                    ) : (
                      c.header
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {loading || !rows.length ? (
              <tr>
                <td
                  colSpan={columns.length + Number(!!selectable)}
                  role="status"
                >
                  <span key={loading ? "busy" : "empty"} className={ui.enter}>
                    {loading ? "Loading…" : emptyMessage}
                  </span>
                </td>
              </tr>
            ) : (
              sorted.map((r, index) => {
                const id = rowKey(r),
                  active = selectedIds.has(id);
                return (
                  <motion.tr
                    key={id}
                    className={rowClassName?.(r, index)}
                    data-selected={active}
                    layout={animateRows && !reduced ? "position" : false}
                    layoutDependency={index}
                    transition={transitionFor("indicator", reduced)}
                  >
                    {selectable && (
                      <td>
                        <Choice
                          size={size}
                          kind="checkbox"
                          aria-label={"Select " + id}
                          checked={active}
                          onKeyDown={(event) => {
                            if (event.key === " " && event.shiftKey) {
                              event.preventDefault();
                              if (!event.repeat) select(index, true);
                            }
                          }}
                          onChange={(event) =>
                            select(
                              index,
                              "shiftKey" in event.nativeEvent &&
                                !!event.nativeEvent.shiftKey,
                            )
                          }
                        >
                          <CheckMark />
                        </Choice>
                      </td>
                    )}
                    {columns.map((c) => (
                      <td
                        key={c.id}
                        data-sorted={order?.column === c.id || undefined}
                        style={{ textAlign: c.align }}
                      >
                        {c.cell(r)}
                      </td>
                    ))}
                  </motion.tr>
                );
              })
            )}
          </tbody>
          {footer && (
            <tfoot>
              <tr>
                <td colSpan={columns.length + Number(!!selectable)}>
                  {footer}
                </td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </div>
  );
}
