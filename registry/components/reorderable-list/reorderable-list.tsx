"use client";
import "../../foundation/tokens.css";
import {
  type ReactNode,
  type ComponentPropsWithRef,
  useRef,
  useState,
} from "react";
import { type ControlSize } from "../../foundation/field";
import { SmoothFace } from "../../foundation/smooth-face";
import { transitionFor, useReducedMotion } from "../../foundation/motion";
import s from "./reorderable-list.module.css";
import w from "../../foundation/workflow.module.css";
import { Button } from "../../primitives/button/button";
import { useDragControls, Reorder } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import { DragDropVerticalIcon } from "@hugeicons/core-free-icons";
export type SortableRow = {
  id: string;
  title: string;
  description?: ReactNode;
  icon?: ReactNode;
  disabled?: boolean;
};
export type ReorderableListProps = Omit<
  ComponentPropsWithRef<"div">,
  "children" | "onChange" | "defaultValue"
> & {
  label: string;
  value?: readonly SortableRow[];
  defaultValue?: readonly SortableRow[];
  onChange?: (rows: SortableRow[]) => void;
  onCommit?: (rows: readonly SortableRow[]) => void;
  renderItem?: (row: SortableRow, index: number) => ReactNode;
  size?: ControlSize;
  variant?: "outline" | "soft" | "plain";
  numbered?: boolean;
  disabled?: boolean;
  empty?: ReactNode;
};
export function moveRow<T extends { disabled?: boolean }>(
  items: readonly T[],
  from: number,
  to: number,
) {
  const result = [...items];
  if (
    !items[from] ||
    !items[to] ||
    items
      .slice(Math.min(from, to), Math.max(from, to) + 1)
      .some((x) => x.disabled)
  )
    return result;
  result.splice(to, 0, ...result.splice(from, 1));
  return result;
}
function Row({
  row,
  size,
  disabled,
  children,
  move,
  start,
  finish,
  cancel,
}: {
  row: SortableRow;
  size: ControlSize;
  disabled: boolean;
  children: ReactNode;
  move: (step: number) => void;
  start: () => void;
  finish: () => void;
  cancel: () => void;
}) {
  const controls = useDragControls(),
    reduced = useReducedMotion();
  return (
    <Reorder.Item
      value={row.id}
      className={[w.row, w.panel, s.item].join(" ")}
      dragListener={false}
      dragControls={controls}
      dragMomentum={false}
      layout="position"
      transition={transitionFor("indicator", reduced)}
      onDragStart={start}
      onDragEnd={finish}
      whileDrag={reduced ? undefined : { scale: 1.012 }}
      data-disabled={disabled}
    >
      <SmoothFace radius={9} />
      <Button
        size={size}
        disabled={disabled}
        iconOnly
        variant="ghost"
        className={[w.action, s.handle].join(" ")}
        aria-label={"Move " + row.title}
        aria-description="Drag or press the up and down arrow keys. Home and End move to the first and last positions."
        onPointerDown={(e) => {
          if (e.isPrimary && !e.button && !disabled) {
            controls.start(e);
          }
        }}
        onPointerCancel={() => {
          controls.cancel();
          cancel();
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            controls.cancel();
            cancel();
            return;
          }
          const delta = (
            {
              ArrowUp: -1,
              ArrowDown: 1,
              Home: -Infinity,
              End: Infinity,
            } as Record<string, number>
          )[e.key];
          if (delta) {
            e.preventDefault();
            move(delta);
          }
        }}
      >
        <HugeiconsIcon icon={DragDropVerticalIcon} />
      </Button>
      {children}
    </Reorder.Item>
  );
}
export function ReorderableList({
  label,
  value,
  defaultValue = [],
  onChange,
  onCommit,
  renderItem,
  size = "md",
  variant = "outline",
  numbered,
  disabled,
  empty = "No items",
  className,
  ...props
}: ReorderableListProps) {
  const [local, set] = useState(defaultValue),
    rows = value ?? local,
    [note, say] = useState(""),
    origin = useRef<readonly SortableRow[] | null>(null),
    latest = useRef<readonly SortableRow[]>(rows);
  function update(next: SortableRow[], commit = false) {
    latest.current = next;
    set(next);
    onChange?.(next);
    if (commit) onCommit?.(next);
  }
  function finish() {
    if (origin.current && latest.current !== origin.current)
      onCommit?.(latest.current);
    origin.current = null;
  }
  function cancel() {
    if (origin.current) {
      update([...origin.current]);
      origin.current = null;
    }
  }
  function move(index: number, delta: number) {
    const to = Math.max(0, Math.min(rows.length - 1, index + delta));
    if (index === to) return;
    const next = moveRow(rows, index, to);
    if (next[to] !== rows[index]) return;
    update(next, true);
    say(rows[index]!.title + " moved to " + (to + 1) + " of " + rows.length);
  }
  return (
    <div
      {...props}
      className={[w.root, s.root, className].join(" ")}
      data-size={size}
      data-variant={variant}
      data-disabled={disabled}
    >
      <Reorder.Group
        as="ol"
        axis="y"
        aria-label={label}
        className={s.list}
        values={rows.map((r) => r.id)}
        onReorder={(ids) => {
          if (disabled || rows.some((r, i) => r.disabled && ids[i] !== r.id))
            return;
          update(ids.map((id) => rows.find((r) => r.id === id)!));
        }}
      >
        {rows.map((r, i) => (
          <Row
            key={r.id}
            row={r}
            size={size}
            disabled={!!(disabled || r.disabled)}
            move={(delta) => move(i, delta)}
            start={() => {
              origin.current = rows;
              latest.current = rows;
            }}
            finish={finish}
            cancel={cancel}
          >
            {numbered && <span className={w.time}>{i + 1}</span>}
            {renderItem ? (
              renderItem(r, i)
            ) : (
              <>
                {r.icon}
                <div className={w.copy}>
                  <span className={w.title}>{r.title}</span>
                  {r.description && (
                    <span className={w.detail}>{r.description}</span>
                  )}
                </div>
              </>
            )}
          </Row>
        ))}
      </Reorder.Group>
      {!rows.length && <div className={w.empty}>{empty}</div>}
      <span role="status" className={s.sr}>
        {note}
      </span>
    </div>
  );
}
