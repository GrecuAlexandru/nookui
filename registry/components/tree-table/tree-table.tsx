"use client";
import { InsetButton } from "../../primitives/button/button";
import { IconMorph } from "../../primitives/icon-morph/icon-morph";
import { useMemo, type ComponentPropsWithRef, type ReactNode } from "react";
import { AnimatePresence } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowUpDownIcon } from "@hugeicons/core-free-icons";
import {
  BranchMark,
  useTreeRows,
  TreeLine,
} from "../../primitives/tree-view/tree-view";
import { Checkbox } from "../../primitives/checkbox/checkbox";
import { SmoothFace } from "../../foundation/smooth-face";
import type { ControlSize } from "../../foundation/field";
import {
  useValue,
  ContentNotice,
  useRetryFocus,
  type ContentState,
} from "../../foundation/content";
import ui from "../../foundation/surface.module.css";
import clip from "../../foundation/smooth.module.css";
import s from "./tree-table.module.css";

export type TreeRecord<T> = {
  id: string;
  label: string;
  data: T;
  disabled?: boolean;
  children?: readonly TreeRecord<T>[];
};
export type TreeColumn<T> = {
  id: string;
  header: string;
  cell?: (row: TreeRecord<T>) => ReactNode;
  compare?: (a: TreeRecord<T>, b: TreeRecord<T>) => number;
  width?: string;
  align?: "start" | "end" | "center";
};
type Sort = { column: string; direction: "ascending" | "descending" };
export type TreeTableProps<T> = Omit<
  ComponentPropsWithRef<"div">,
  "children" | "onChange"
> &
  ContentState & {
    rows: readonly TreeRecord<T>[];
    columns: readonly TreeColumn<T>[];
    label: string;
    size?: ControlSize;
    variant?: "plain" | "outline" | "striped";
    sort?: Sort | null;
    defaultSort?: Sort | null;
    onSortChange?: (sort: Sort | null) => void;
    selectable?: boolean;
    selected?: readonly string[];
    defaultSelected?: readonly string[];
    onSelectionChange?: (ids: string[]) => void;
    expanded?: readonly string[];
    defaultExpanded?: readonly string[];
    onExpandedChange?: (ids: string[]) => void;
    onActivate?: (row: TreeRecord<T>) => void;
    disabled?: boolean;
    readOnly?: boolean;
    maxHeight?: number | string;
  };

export function sortSiblings<T>(
  rows: readonly TreeRecord<T>[],
  compare: NonNullable<TreeColumn<T>["compare"]>,
  descending = false,
): TreeRecord<T>[] {
  return [...rows]
    .sort((a, b) => (descending ? compare(b, a) : compare(a, b)))
    .map((r) =>
      r.children
        ? { ...r, children: sortSiblings(r.children, compare, descending) }
        : r,
    );
}

function leafIds<T>(rows: readonly TreeRecord<T>[]): string[] {
  return rows.flatMap((r) =>
    r.disabled ? [] : r.children?.length ? leafIds(r.children) : [r.id],
  );
}

export function TreeTable<T>({
  rows,
  columns,
  label,
  size = "md",
  variant = "outline",
  sort,
  defaultSort = null,
  onSortChange,
  selected,
  defaultSelected = [],
  onSelectionChange,
  expanded,
  defaultExpanded,
  onExpandedChange,
  onActivate,
  disabled,
  readOnly,
  selectable,
  maxHeight,
  loading,
  error,
  emptyMessage,
  onRetry,
  className = "",
  ...props
}: TreeTableProps<T>) {
  const [order, orderBy] = useValue(sort, defaultSort, onSortChange);
  const [ids, choose] = useValue<readonly string[]>(
    selected,
    defaultSelected,
    (next) => onSelectionChange?.([...next]),
  );
  const cmp = columns.find((c) => c.id === order?.column)?.compare;
  const nodes = useMemo(
    () =>
      cmp ? sortSiblings(rows, cmp, order?.direction === "descending") : rows,
    [cmp, rows, order],
  );
  const { retry, focusOnRecovery } = useRetryFocus(onRetry);
  const tree = useTreeRows<TreeRecord<T>>(nodes, {
    onCurrentMount: focusOnRecovery,
    expanded,
    defaultExpanded,
    onExpandedChange,
    disabled,
  });
  const tracks = {
    gridTemplateColumns:
      (selectable ? "34px " : "") +
      columns
        .map(
          (c, i) => c.width ?? (i ? "minmax(70px,1fr)" : "minmax(145px,2fr)"),
        )
        .join(" "),
  };
  const selectedSet = new Set(ids);
  function control(
    items: readonly TreeRecord<T>[],
    name: string,
    header = false,
  ) {
    const leaves = leafIds(items),
      count = leaves.filter((id) => selectedSet.has(id)).length;
    const checked = !!count && count === leaves.length;
    function toggle() {
      if (!disabled && !readOnly) {
        const next = new Set(ids);
        for (const id of leaves) {
          if (checked) next.delete(id);
          else next.add(id);
        }
        choose([...next]);
      }
    }
    return {
      checked,
      toggle,
      cell: selectable ? (
        <div
          role={header ? "columnheader" : "gridcell"}
          onClick={(e) => e.stopPropagation()}
          className={s.check}
        >
          <Checkbox
            tabIndex={header ? 0 : -1}
            aria-label={name}
            checked={checked}
            disabled={disabled || readOnly || !leaves.length}
            size="sm"
            indeterminate={!!count && !checked}
            onChange={toggle}
          />
        </div>
      ) : null,
    };
  }
  const busy = !!(loading || error || !rows.length);
  return (
    <div
      {...props}
      className={[ui.box, s.frame, className].join(" ")}
      data-size={size}
      data-variant={variant}
      aria-busy={loading}
    >
      {variant !== "plain" && <SmoothFace />}
      {busy ? (
        <ContentNotice
          {...{ loading, error, onRetry: retry, emptyMessage }}
          retryRef={focusOnRecovery}
        />
      ) : (
        <div
          data-nook-scroll=""
          className={clip.clip + " " + s.scroll}
          style={{ maxHeight }}
        >
          <div
            role="treegrid"
            aria-label={label}
            aria-multiselectable={selectable}
            className={s.grid}
          >
            <div role="row" className={s.head} style={tracks}>
              {control(rows, "Select all rows", true).cell}
              {columns.map((c) => {
                const direction =
                  order?.column === c.id ? order.direction : undefined;
                return (
                  <div
                    key={c.id}
                    role="columnheader"
                    aria-sort={direction}
                    style={{ textAlign: c.align }}
                  >
                    {c.compare ? (
                      <InsetButton
                        radius={6}
                        disabled={disabled}
                        onClick={() =>
                          orderBy(
                            direction === "descending"
                              ? null
                              : {
                                  column: c.id,
                                  direction: direction
                                    ? "descending"
                                    : "ascending",
                                },
                          )
                        }
                      >
                        {c.header}
                        {direction ? (
                          <IconMorph
                            name="chevron"
                            active={direction === "ascending"}
                            size={13}
                          />
                        ) : (
                          <HugeiconsIcon
                            icon={ArrowUpDownIcon}
                            aria-hidden
                            size={13}
                          />
                        )}
                      </InsetButton>
                    ) : (
                      c.header
                    )}
                  </div>
                );
              })}
            </div>
            <AnimatePresence initial={false}>
              {tree.rows.map((row) => {
                const { node, open } = row,
                  selection = control([node], "Select " + node.label);
                const activate = () => {
                  if (open !== undefined) tree.toggle(node.id);
                  else onActivate?.(node);
                };
                const bind = tree.bind(row, activate);
                return (
                  <TreeLine key={node.id} layout>
                    <div
                      role="row"
                      className={s.row}
                      style={tracks}
                      aria-selected={selectable ? selection.checked : undefined}
                      {...bind}
                      onKeyDown={(e) => {
                        if (
                          selectable &&
                          e.key === " " &&
                          e.currentTarget === e.target &&
                          !bind["aria-disabled"]
                        ) {
                          e.preventDefault();
                          selection.toggle();
                        } else bind.onKeyDown(e);
                      }}
                      onClick={(e) => {
                        if (
                          !bind["aria-disabled"] &&
                          !(e.target as Element).closest(
                            "a,input,button,select,textarea",
                          )
                        ) {
                          e.currentTarget.focus();
                          activate();
                        }
                      }}
                    >
                      <SmoothFace radius={6} />
                      {selection.cell}
                      {columns.map((c, i) => (
                        <div
                          key={c.id}
                          role="gridcell"
                          data-sorted={order?.column === c.id || undefined}
                          style={{
                            textAlign: c.align,
                            paddingInlineStart: i
                              ? undefined
                              : Math.min(4 + (row.level - 1) * 13, 80),
                          }}
                        >
                          {!i && <BranchMark open={open} />}
                          <span>{c.cell ? c.cell(node) : node.label}</span>
                        </div>
                      ))}
                    </div>
                  </TreeLine>
                );
              })}
            </AnimatePresence>
          </div>
        </div>
      )}
    </div>
  );
}
