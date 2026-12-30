"use client";
import { IconMorph } from "../../foundation/icon-morph";
import {
  useState,
  useRef,
  useId,
  type ComponentPropsWithRef,
  type ReactNode,
  type KeyboardEvent,
} from "react";
import { motion, AnimatePresence, useIsPresent } from "motion/react";
import {
  File02Icon,
  Folder01Icon,
  FolderOpenIcon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useReducedMotion, transitionFor } from "../../foundation/motion";
import { SmoothFace } from "../../foundation/smooth-face";
import type { ControlSize } from "../../foundation/field";
import {
  useValue,
  ContentNotice,
  useRetryFocus,
  type ContentState,
} from "../../foundation/content";
import ui from "../../foundation/surface.module.css";
import s from "./tree-view.module.css";

export type TreeNode = {
  id: string;
  label: string;
  icon?: ReactNode;
  description?: ReactNode;
  disabled?: boolean;
  children?: readonly TreeNode[];
};
type Expansion = {
  expanded?: readonly string[];
  defaultExpanded?: readonly string[];
  onExpandedChange?: (ids: string[]) => void;
};
export type TreeViewProps = Omit<
  ComponentPropsWithRef<"div">,
  "defaultValue" | "onChange" | "children"
> &
  Expansion &
  ContentState & {
    nodes: readonly TreeNode[];
    value?: string | null;
    defaultValue?: string | null;
    onChange?: (id: string) => void;
    size?: ControlSize;
    variant?: "plain" | "outline" | "soft";
    disabled?: boolean;
    readOnly?: boolean;
    showIcons?: boolean;
    renderLabel?: (node: TreeNode) => ReactNode;
    /** Noninteractive detail such as a file size, count or shortcut. */
    renderEnd?: (node: TreeNode) => ReactNode;
    expandOnSelect?: boolean;
  };

type Entry<N> = {
  node: N;
  level: number;
  parent?: string;
  position: number;
  count: number;
  open?: boolean;
};
export function visibleRows<N extends { id: string; children?: readonly N[] }>(
  nodes: readonly N[],
  open: ReadonlySet<string>,
  level = 1,
  parent?: string,
): Entry<N>[] {
  return nodes.flatMap((node, i) => {
    const expanded = node.children?.length ? open.has(node.id) : undefined;
    return [
      {
        node,
        level,
        parent,
        position: i + 1,
        count: nodes.length,
        open: expanded,
      },
      ...(expanded
        ? visibleRows(node.children!, open, level + 1, node.id)
        : []),
    ];
  });
}

export function useTreeRows<
  N extends {
    id: string;
    label: string;
    disabled?: boolean;
    children?: readonly N[];
  },
>(
  nodes: readonly N[],
  {
    expanded,
    defaultExpanded = [],
    onExpandedChange,
    disabled,
    selected,
    onCurrentMount,
  }: {
    disabled?: boolean;
    selected?: string | null;
    onCurrentMount?: (el: HTMLElement) => void;
  } & Expansion,
) {
  const [ids, change] = useValue<readonly string[]>(
    expanded,
    defaultExpanded,
    (next) => onExpandedChange?.([...next]),
  );
  const rows = visibleRows(nodes, new Set(ids));
  const [focus, move] = useState(selected);
  const enabled = rows.filter((row) => !row.node.disabled);
  const current =
    enabled.find((r) => r.node.id === focus) ??
    enabled.find((r) => r.node.id === selected) ??
    enabled[0];
  const refs = useRef(new Map<string, HTMLElement>());
  const search = useRef({ at: -1000, prefix: "" });
  function toggle(id: string) {
    change(ids.includes(id) ? ids.filter((i) => i !== id) : [...ids, id]);
  }
  function bind(row: Entry<N>, activate: () => void) {
    const {
      node: { id },
      parent,
      open,
    } = row;
    const blocked = disabled || row.node.disabled;
    return {
      ref: (el: HTMLElement | null) => {
        if (el) {
          refs.current.set(id, el);
          if (!blocked && row === current) onCurrentMount?.(el);
        } else refs.current.delete(id);
      },
      tabIndex: !blocked && row === current ? 0 : -1,
      "aria-level": row.level,
      "aria-setsize": row.count,
      "aria-posinset": row.position,
      "aria-expanded": open,
      "aria-disabled": blocked,
      onFocus: () => move(id),
      onKeyDown(e: KeyboardEvent<HTMLElement>) {
        if (
          e.target !== e.currentTarget ||
          blocked ||
          e.altKey ||
          e.ctrlKey ||
          e.metaKey ||
          e.defaultPrevented
        )
          return;
        const i = enabled.indexOf(row),
          rtl = getComputedStyle(e.currentTarget).direction === "rtl";
        let target: string | undefined;
        switch (e.key) {
          case "Home":
            target = enabled[0]?.node.id;
            break;
          case "End":
            target = enabled.at(-1)?.node.id;
            break;
          case "ArrowDown":
            target = enabled[i + 1]?.node.id;
            break;
          case "ArrowUp":
            target = enabled[i - 1]?.node.id;
            break;
          case rtl ? "ArrowLeft" : "ArrowRight":
            if (open === false) toggle(id);
            else if (open && (enabled[i + 1]?.level ?? 0) > row.level)
              target = enabled[i + 1]?.node.id;
            break;
          case rtl ? "ArrowRight" : "ArrowLeft":
            if (open) toggle(id);
            else target = parent;
            break;
          case "*":
            change([
              ...new Set([
                ...ids,
                ...enabled
                  .filter((r) => r.parent === parent && r.open === false)
                  .map((r) => r.node.id),
              ]),
            ]);
            break;
          case " ":
          case "Enter":
            if (!e.repeat) activate();
            break;
          default: {
            if (e.key.length !== 1) return;
            const key = e.key.toLocaleLowerCase();
            const prefix =
              e.timeStamp - search.current.at > 650 ||
              search.current.prefix === key
                ? key
                : search.current.prefix + key;
            search.current = { prefix, at: e.timeStamp };
            target = [...enabled.slice(i + 1), ...enabled.slice(0, i + 1)].find(
              (r) => r.node.label.toLocaleLowerCase().startsWith(prefix),
            )?.node.id;
          }
        }
        e.preventDefault();
        if (target != null) refs.current.get(target)?.focus();
      },
    };
  }
  return { rows, bind, toggle };
}

export function TreeLine({
  children,
  layout = false,
}: {
  children: ReactNode;
  layout?: boolean;
}) {
  const reduced = useReducedMotion(),
    present = useIsPresent();
  return (
    <motion.div
      role="presentation"
      inert={!present}
      className={s.line}
      layout={layout && !reduced ? "position" : false}
      initial={reduced ? false : { height: 0, opacity: 0 }}
      animate={{
        height: "auto",
        opacity: 1,
        transitionEnd: { overflow: "visible" },
      }}
      exit={{ height: 0, opacity: 0, overflow: "clip" }}
      transition={transitionFor("indicator", reduced)}
    >
      {children}
    </motion.div>
  );
}
export function BranchMark({ open }: { open?: boolean }) {
  return (
    <span
      aria-hidden
      className={s.caret}
      data-caret={open !== undefined ? "" : undefined}
    >
      {open !== undefined && (
        <IconMorph
          name="chevron"
          size={14}
          active={!open}
          turn={-90}
          strokeWidth={2}
        />
      )}
    </span>
  );
}
export function TreeView({
  nodes,
  value,
  defaultValue = null,
  onChange,
  expanded,
  defaultExpanded,
  onExpandedChange,
  showIcons = true,
  renderLabel,
  renderEnd,
  expandOnSelect = false,
  variant = "outline",
  size = "md",
  disabled,
  readOnly,
  loading,
  error,
  onRetry,
  emptyMessage,
  className = "",
  ...props
}: TreeViewProps) {
  const [selected, select] = useValue<string | null>(
    value,
    defaultValue,
    (id) => {
      if (id !== null) onChange?.(id);
    },
  );
  const { retry, focusOnRecovery } = useRetryFocus(onRetry);
  const tree = useTreeRows(nodes, {
    onCurrentMount: focusOnRecovery,
    expanded,
    defaultExpanded,
    onExpandedChange,
    disabled,
    selected,
  });
  const uid = useId(),
    reduced = useReducedMotion();
  const busy = !!(loading || error || !nodes.length);
  return (
    <div
      {...props}
      className={[ui.box, s.tree, className].join(" ")}
      data-size={size}
      data-variant={variant}
      data-nook-scroll=""
      role={busy ? "group" : "tree"}
      aria-label={props["aria-label"] ?? "Files"}
      aria-busy={loading}
    >
      {variant !== "plain" && <SmoothFace />}
      {busy ? (
        <ContentNotice
          {...{ loading, error, onRetry: retry, emptyMessage }}
          retryRef={focusOnRecovery}
        />
      ) : (
        <AnimatePresence initial={false}>
          {tree.rows.map((row) => {
            const { node, open } = row,
              end = renderEnd?.(node),
              chosen = selected === node.id,
              blocked = disabled || node.disabled;
            const activate = () => {
              if (!readOnly) select(node.id);
              if ((expandOnSelect || readOnly) && open !== undefined)
                tree.toggle(node.id);
            };
            return (
              <TreeLine key={node.id}>
                <div
                  role="treeitem"
                  {...tree.bind(row, activate)}
                  aria-selected={chosen}
                  data-disabled={blocked || undefined}
                  className={ui.option + " " + s.item}
                  style={{
                    paddingInlineStart: Math.min((row.level - 1) * 16 + 3, 115),
                  }}
                  onClick={(e) => {
                    if (blocked) return;
                    e.currentTarget.focus();
                    if ((e.target as Element).closest("[data-caret]"))
                      tree.toggle(node.id);
                    else activate();
                  }}
                >
                  <SmoothFace radius={7} />
                  {chosen && (
                    <motion.span
                      aria-hidden
                      initial={false}
                      layoutId={reduced ? undefined : uid}
                      transition={transitionFor("indicator", reduced)}
                      className={s.selection}
                    >
                      <SmoothFace radius={7} />
                    </motion.span>
                  )}
                  <BranchMark open={open} />
                  {showIcons &&
                    (node.icon ?? (
                      <HugeiconsIcon
                        icon={
                          open === undefined
                            ? File02Icon
                            : open
                              ? FolderOpenIcon
                              : Folder01Icon
                        }
                        size={16}
                        aria-hidden
                      />
                    ))}
                  <span className={s.label}>
                    {renderLabel ? renderLabel(node) : node.label}
                    {node.description && <small>{node.description}</small>}
                  </span>
                  {end != null && <span className={s.end}>{end}</span>}
                </div>
              </TreeLine>
            );
          })}
        </AnimatePresence>
      )}
    </div>
  );
}
