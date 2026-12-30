"use client";
import { InsetButton } from "../../primitives/button/button";
import { IconMorph } from "../../primitives/icon-morph/icon-morph";
import {
  useState,
  useLayoutEffect,
  useRef,
  useId,
  type ReactNode,
  type ComponentPropsWithRef,
  type KeyboardEvent,
} from "react";
import { motion } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowDown02Icon,
  ArrowUp02Icon,
  ArrowUpDownIcon,
} from "@hugeicons/core-free-icons";
import "../../foundation/tokens.css";
import { useControl } from "../../foundation/use-control";
import { SmoothFace } from "../../foundation/smooth-face";
import { useReducedMotion, transitionFor } from "../../foundation/motion";
import type { ControlSize } from "../../foundation/field";
import { Input } from "../../primitives/input/input";
import { Tooltip } from "../../primitives/tooltip/tooltip";
import smooth from "../../foundation/smooth.module.css";
import ui from "../../foundation/surface.module.css";
import s from "./data-grid.module.css";
import { orderedRows, columnWidth, type GridSort } from "./model";
export type { GridSort };
export type GridColumn<T> = {
  id: string;
  header: string;
  cell: (row: T) => ReactNode;
  compare?: (a: T, b: T) => number;
  width?: number;
  minWidth?: number;
  maxWidth?: number;
  align?: "start" | "center" | "end";
  edit?: {
    read: (row: T) => string;
    write: (row: T, value: string) => T;
    validate?: (row: T, value: string) => string | undefined;
  };
};
type Widths = Record<string, number>;
export type DataGridProps<T> = Omit<
  ComponentPropsWithRef<"table">,
  "children" | "onChange"
> & {
  label: string;
  columns: readonly GridColumn<T>[];
  rowKey: (row: T) => string;
  rows?: readonly T[];
  defaultRows?: readonly T[];
  onChange?: (rows: T[]) => void;
  sort?: GridSort | null;
  defaultSort?: GridSort | null;
  onSortChange?: (sort: GridSort) => void;
  widths?: Widths;
  defaultWidths?: Widths;
  onWidthsChange?: (widths: Widths) => void;
  size?: ControlSize;
  density?: "compact" | "regular" | "relaxed";
  animateRows?: boolean;
  rowClassName?: (row: T, index: number) => string | undefined;
  variant?: "plain" | "outline" | "striped" | "grid";
  readOnly?: boolean;
  disabled?: boolean;
  resizable?: boolean;
  maxHeight?: number;
  loading?: boolean;
  emptyMessage?: ReactNode;
  error?: ReactNode;
};
type Cell = { key: string | null; column: string };
type Draft = Cell & { value: string; error?: string };
function matches(cell: Cell | null, key: string | null, column: string) {
  return cell?.key === key && cell.column === column;
}
export function DataGrid<T>({
  label,
  columns,
  rowKey,
  rows,
  defaultRows = [],
  onChange,
  size = "md",
  density = "regular",
  animateRows = true,
  rowClassName,
  variant = "outline",
  sort,
  defaultSort = null,
  onSortChange,
  widths,
  defaultWidths = {},
  onWidthsChange,
  readOnly,
  disabled,
  resizable = true,
  maxHeight = 312,
  loading,
  emptyMessage = "No rows",
  error,
  ref,
  className,
  ...props
}: DataGridProps<T>) {
  const [records, setRows, table] = useControl(rows, defaultRows, ref);
  const [order, setSort] = useControl(sort, defaultSort, undefined);
  const [sizes, setSizes] = useControl(widths, defaultWidths, undefined);
  const [active, focus] = useState<Cell | null>(null);
  const [draft, edit] = useState<Draft | null>(null);
  const [dragging, drag] = useState<string | null>(null);
  const restoring = useRef(false);
  const origin = useRef({
    x: 0,
    width: 0,
    sign: 1,
    sizes,
    pixels: [] as number[],
  });
  const reduced = useReducedMotion();
  const hint = useId();
  const visible = loading || error ? [] : orderedRows(records, order, columns);
  const blocked = !!(disabled || loading || error);
  const canEdit = !blocked && !readOnly;
  const status = loading
    ? "Loading…"
    : error || (!visible.length && emptyMessage);
  const current =
    active &&
    columns.some((c) => c.id === active.column) &&
    (active.key === null || visible.some((row) => rowKey(row) === active.key))
      ? active
      : { key: null, column: columns[0]?.id ?? "" };
  const [available, measure] = useState(0);
  useLayoutEffect(() => {
    const viewport = table.current?.parentElement;
    if (!viewport || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => measure(viewport.clientWidth));
    observer.observe(viewport);
    return () => observer.disconnect();
  }, [table]);
  const sizesPx = columns.map((c) => columnWidth(c, sizes[c.id]));
  // Only unadjusted columns share surplus space. A resized header keeps its requested width.
  const spare = Math.max(0, available - sizesPx.reduce((a, b) => a + b, 0));
  const flexible = columns.filter((c) => sizes[c.id] === undefined);
  columns.forEach((c, i) => {
    if (sizes[c.id] === undefined)
      sizesPx[i] = columnWidth(c, sizesPx[i]! + spare / flexible.length);
  });
  function publishWidths(next: Widths) {
    setSizes(next);
    onWidthsChange?.(next);
  }
  function resize(
    c: GridColumn<T>,
    width: number,
    start = { sizes, pixels: sizesPx },
  ) {
    // Freeze the columns before the grip at their actual rendered widths.
    // Only trailing columns may absorb spare room during the gesture.
    const next = { ...start.sizes };
    for (const [index, column] of columns.entries()) {
      if (column.id === c.id) break;
      next[column.id] = start.pixels[index]!;
    }
    next[c.id] = columnWidth(c, width);
    publishWidths(next);
  }
  function changeSort(c: GridColumn<T>) {
    if (!c.compare || blocked) return;
    const next: GridSort = {
      column: c.id,
      direction:
        order?.column === c.id && order.direction === "ascending"
          ? "descending"
          : "ascending",
    };
    setSort(next);
    onSortChange?.(next);
  }
  function move(r: number, i: number) {
    const cell =
      table.current?.rows[Math.min(visible.length, Math.max(0, r))]?.cells[
        Math.min(columns.length - 1, Math.max(0, i))
      ];
    cell?.focus();
  }
  function navigate(
    event: KeyboardEvent<HTMLTableCellElement>,
    r: number,
    i: number,
    c: GridColumn<T>,
  ) {
    if (
      blocked ||
      event.defaultPrevented ||
      event.target !== event.currentTarget
    )
      return;
    const rtl = event.currentTarget.matches(":dir(rtl)") ? -1 : 1;
    let dx = 0,
      dy = 0;
    switch (event.key) {
      case "ArrowUp":
        dy = -1;
        break;
      case "ArrowDown":
        dy = 1;
        break;
      case "ArrowLeft":
        dx = -rtl;
        break;
      case "ArrowRight":
        dx = rtl;
        break;
      case "Home":
        dx = -columns.length;
        if (event.ctrlKey || event.metaKey) dy = -visible.length;
        break;
      case "End":
        dx = columns.length;
        if (event.ctrlKey || event.metaKey) dy = visible.length;
        break;
      case "Enter":
      case "F2":
      case " ": {
        const row = visible[r - 1];
        if (!r && c.compare) changeSort(c);
        else if (row && canEdit && c.edit)
          edit({ key: rowKey(row), column: c.id, value: c.edit.read(row) });
        else return;
        event.preventDefault();
        return;
      }
      default:
        return;
    }
    event.preventDefault();
    if (!r && event.shiftKey && Math.abs(dx) === 1 && resizable)
      resize(c, sizesPx[i]! + 10 * dx);
    else move(r + dy, i + dx);
  }
  function restoreCell(r: number, i: number) {
    restoring.current = true;
    move(r, i);
    restoring.current = false;
  }
  function finish(
    row: T,
    c: GridColumn<T>,
    r: number,
    i: number,
    restore: boolean,
  ) {
    if (restoring.current || !draft || !c.edit || !canEdit) return;
    const issue = c.edit.validate?.(row, draft.value);
    if (issue) {
      edit({ ...draft, error: issue });
      return;
    }
    const updated = c.edit.write(row, draft.value);
    const next = records.map((record) =>
      rowKey(record) === draft.key ? updated : record,
    );
    edit(null);
    if (restore) restoreCell(r, i);
    setRows(next);
    onChange?.(next);
  }
  return (
    <div
      className={ui.box + " " + s.frame}
      data-density={density}
      data-size={size}
      data-variant={variant}
      data-dragging={!!dragging}
    >
      {variant !== "plain" && <SmoothFace />}
      <div
        data-nook-scroll=""
        className={s.scroll + " " + smooth.clip}
        style={{ maxHeight }}
      >
        <table
          {...props}
          className={[s.table, className].filter(Boolean).join(" ")}
          ref={table}
          role="grid"
          aria-label={label}
          aria-busy={loading}
          aria-readonly={readOnly}
          aria-disabled={disabled}
          style={{
            width: sizesPx.reduce((a, b) => a + b, 0),
            ...props.style,
          }}
        >
          <colgroup>
            {columns.map((c, i) => (
              <col key={c.id} style={{ width: sizesPx[i] }} />
            ))}
          </colgroup>
          <thead>
            <tr>
              {columns.map((c, i) => {
                const direction =
                  order?.column === c.id ? order.direction : undefined;
                return (
                  <th
                    scope="col"
                    key={c.id}
                    tabIndex={
                      matches(current, null, c.id) && !disabled ? 0 : -1
                    }
                    aria-sort={direction}
                    aria-keyshortcuts={
                      resizable ? "Shift+ArrowLeft Shift+ArrowRight" : undefined
                    }
                    onFocus={() => focus({ key: null, column: c.id })}
                    onKeyDown={(e) => navigate(e, 0, i, c)}
                    style={{ textAlign: c.align }}
                  >
                    {c.compare ? (
                      <InsetButton
                        radius={6}
                        className={s.sort}
                        tabIndex={-1}
                        disabled={blocked}
                        onClick={(e) => {
                          e.currentTarget.parentElement?.focus();
                          changeSort(c);
                        }}
                      >
                        {c.header}
                        {direction ? (
                          <IconMorph
                            active={direction === "descending"}
                            size={14}
                            icons={[
                              <HugeiconsIcon
                                icon={ArrowUp02Icon}
                                strokeWidth={1.75}
                              />,
                              <HugeiconsIcon
                                icon={ArrowDown02Icon}
                                strokeWidth={1.75}
                              />,
                            ]}
                          />
                        ) : (
                          <HugeiconsIcon
                            icon={ArrowUpDownIcon}
                            aria-hidden
                            size={14}
                          />
                        )}
                      </InsetButton>
                    ) : (
                      c.header
                    )}
                    {resizable && !blocked && (
                      <Tooltip
                        content="Drag to resize. Double-click to reset. Use Shift and arrow keys on the header."
                        disabled={!!dragging}
                      >
                        <span
                          className={s.handle}
                          aria-hidden
                          data-resize-handle=""
                          onPointerDown={(e) => {
                            if (e.button !== 0 || !e.isPrimary || dragging)
                              return;
                            e.preventDefault();
                            const node = e.currentTarget;
                            origin.current = {
                              x: e.clientX,
                              sizes,
                              pixels: sizesPx,
                              width:
                                node.parentElement!.getBoundingClientRect()
                                  .width,
                              sign: node.matches(":dir(rtl)") ? -1 : 1,
                            };
                            node.setPointerCapture(e.pointerId);
                            node.parentElement?.focus({ preventScroll: true });
                            drag(c.id);
                          }}
                          onPointerMove={(e) => {
                            if (!e.currentTarget.hasPointerCapture(e.pointerId))
                              return;
                            const { x, width, sign } = origin.current;
                            resize(
                              c,
                              width + sign * (e.clientX - x),
                              origin.current,
                            );
                          }}
                          onLostPointerCapture={() => drag(null)}
                          onPointerCancel={() =>
                            publishWidths(origin.current.sizes)
                          }
                          onDoubleClick={() => {
                            const next = { ...sizes };
                            const initial = defaultWidths[c.id];
                            if (initial === undefined) delete next[c.id];
                            else next[c.id] = initial;
                            publishWidths(next);
                          }}
                        />
                      </Tooltip>
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {status ? (
              <tr>
                <td colSpan={columns.length}>
                  <div className={ui.enter} role={error ? "alert" : "status"}>
                    {status}
                  </div>
                </td>
              </tr>
            ) : (
              visible.map((row, index) => {
                const key = rowKey(row),
                  r = index + 1;
                return (
                  <motion.tr
                    key={key}
                    className={rowClassName?.(row, index)}
                    layout={animateRows && !reduced && !dragging && "position"}
                    layoutDependency={index}
                    transition={transitionFor("indicator", reduced)}
                  >
                    {columns.map((c, i) => {
                      const editing =
                        canEdit && c.edit && draft && matches(draft, key, c.id);
                      return (
                        <td
                          key={c.id}
                          role="gridcell"
                          tabIndex={
                            matches(current, key, c.id) && !editing && !disabled
                              ? 0
                              : -1
                          }
                          aria-readonly={!canEdit || !c.edit}
                          style={{ textAlign: c.align }}
                          data-editing={!!editing}
                          data-sorted={order?.column === c.id || undefined}
                          onFocus={() => focus({ key, column: c.id })}
                          onClick={(e) => {
                            if (
                              !blocked &&
                              !editing &&
                              e.target === e.currentTarget
                            )
                              e.currentTarget.focus();
                          }}
                          onDoubleClick={() => {
                            if (canEdit && c.edit && !editing)
                              edit({
                                key,
                                column: c.id,
                                value: c.edit.read(row),
                              });
                          }}
                          onKeyDown={(e) => navigate(e, r, i, c)}
                        >
                          {editing ? (
                            <>
                              <Input
                                size="sm"
                                autoFocus
                                aria-label={c.header}
                                value={draft.value}
                                aria-invalid={!!draft.error}
                                aria-describedby={
                                  draft.error ? hint : undefined
                                }
                                onFocus={(e) => e.currentTarget.select()}
                                onChange={(e) =>
                                  edit({
                                    ...draft,
                                    value: e.target.value,
                                    error: undefined,
                                  })
                                }
                                onBlur={() => finish(row, c, r, i, false)}
                                onKeyDown={(e) => {
                                  if (e.nativeEvent.isComposing) return;
                                  if (e.key === "Escape") {
                                    e.preventDefault();
                                    edit(null);
                                    restoreCell(r, i);
                                  } else if (e.key === "Enter") {
                                    e.preventDefault();
                                    finish(row, c, r, i, true);
                                  }
                                }}
                              />
                              {draft.error && (
                                <span
                                  id={hint}
                                  role="alert"
                                  className={ui.error}
                                >
                                  {draft.error}
                                </span>
                              )}
                            </>
                          ) : (
                            c.cell(row)
                          )}
                        </td>
                      );
                    })}
                  </motion.tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
