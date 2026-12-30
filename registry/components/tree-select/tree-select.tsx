"use client";
import { IconMorph } from "../../primitives/icon-morph/icon-morph";
import {
  useId,
  useRef,
  useState,
  type ComponentPropsWithRef,
  type ReactNode,
} from "react";
import "../../foundation/tokens.css";
import { CloseMark, Feedback, SearchFrame } from "../../foundation/feedback";
import { SmoothFace } from "../../foundation/smooth-face";
import { useControl } from "../../foundation/use-control";
import type { ControlSize } from "../../foundation/field";
import { TreeView, type TreeNode } from "../../primitives/tree-view/tree-view";
import { Popover, type PopoverProps } from "../../primitives/popover/popover";
import { ButtonBase, Button } from "../../primitives/button/button";
import { Input } from "../../primitives/input/input";
import ui from "../../foundation/surface.module.css";
import s from "./tree-select.module.css";

export type TreeSelectProps = Omit<
  ComponentPropsWithRef<"button">,
  "value" | "defaultValue" | "onChange" | "type" | "children"
> & {
  label: string;
  nodes: readonly TreeNode[];
  value?: string | null;
  defaultValue?: string | null;
  onChange?: (value: string | null) => void;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  searchable?: boolean;
  clearable?: boolean;
  readOnly?: boolean;
  loading?: boolean;
  showPath?: boolean;
  defaultExpanded?: readonly string[];
  placeholder?: string;
  emptyMessage?: ReactNode;
  description?: ReactNode;
  error?: ReactNode;
  size?: ControlSize;
  variant?: "outline" | "soft" | "ghost" | "surface" | "underlined";
  theme?: PopoverProps["theme"];
  side?: PopoverProps["side"];
  align?: PopoverProps["align"];
};
function findPath(nodes: readonly TreeNode[], id: string | null): TreeNode[] {
  for (const node of nodes) {
    if (node.id === id) return [node];
    if (node.children) {
      const path = findPath(node.children, id);
      if (path.length) return [node, ...path];
    }
  }
  return [];
}
function filterTree(
  nodes: readonly TreeNode[],
  query: string,
  expanded: string[],
): TreeNode[] {
  return nodes.flatMap((node) => {
    const children =
      node.children && filterTree(node.children, query, expanded);
    if (children?.length) {
      expanded.push(node.id);
      return [{ ...node, children }];
    }
    return node.label.toLocaleLowerCase().includes(query) ? [node] : [];
  });
}
export function TreeSelect({
  nodes,
  label,
  name,
  size = "md",
  variant = "outline",
  ref,
  value,
  defaultValue = null,
  onChange,
  open,
  defaultOpen = false,
  onOpenChange,
  defaultExpanded,
  placeholder = "Select an item",
  searchable,
  showPath,
  clearable,
  readOnly,
  loading,
  disabled,
  emptyMessage = "No matches",
  error,
  description,
  theme,
  side,
  align = "start",
  id,
  className,
  onKeyDown,
  ...props
}: TreeSelectProps) {
  const [selected, set, trigger] = useControl(value, defaultValue, ref, {
    form: props.form,
  });
  const tree = useRef<HTMLDivElement>(null);
  const [local, setOpen] = useState(defaultOpen);
  const [query, search] = useState("");
  const uid = useId(),
    hint = error || description,
    path = findPath(nodes, selected);
  const [expanded, expand] = useState<readonly string[]>(
    defaultExpanded ?? path.slice(0, -1).map((n) => n.id),
  );
  const matches: string[] = [];
  const filter = query.trim().toLocaleLowerCase();
  const items = filter ? filterTree(nodes, filter, matches) : nodes;
  const summary = loading
    ? "Loading…"
    : path.length
      ? showPath
        ? path.map((n) => n.label).join(" / ")
        : path.at(-1)!.label
      : placeholder;
  const blocked = disabled || loading || readOnly;
  function toggle(next: boolean) {
    if (blocked && next) return;
    setOpen(next);
    onOpenChange?.(next);
    if (!next) search("");
  }
  function choose(id: string | null) {
    if (id)
      expand([
        ...new Set([
          ...expanded,
          ...findPath(nodes, id)
            .slice(0, -1)
            .map((node) => node.id),
        ]),
      ]);
    set(id);
    onChange?.(id);
    if (local || open) toggle(false);
    else trigger.current?.focus();
  }
  return (
    <div
      className={ui.stack + " " + s.frame}
      data-size={size}
      data-invalid={!!error}
      data-disabled={disabled}
      aria-busy={loading}
    >
      <label id={uid + "-label"} htmlFor={id ?? uid}>
        {label}
      </label>
      <div className={ui.field + " " + s.field} data-variant={variant}>
        <SmoothFace />
        <Popover
          label={label}
          size={size}
          className={s.panel}
          open={!blocked && (open ?? local)}
          onOpenChange={toggle}
          theme={theme}
          side={side}
          align={align}
          onOpenAutoFocus={(event) => {
            const target = (
              event.target as HTMLElement
            ).querySelector<HTMLElement>(
              'input[type=search],[role=treeitem][tabindex="0"]',
            );
            if (target) {
              event.preventDefault();
              target.focus();
            }
          }}
          trigger={
            <ButtonBase
              {...props}
              ref={trigger}
              disabled={disabled || loading}
              aria-disabled={readOnly}
              id={id ?? uid}
              className={[s.trigger, className].filter(Boolean).join(" ")}
              aria-labelledby={uid + "-label " + uid + "-value"}
              aria-describedby={
                [props["aria-describedby"], hint && uid + "-hint"]
                  .filter(Boolean)
                  .join(" ") || undefined
              }
              aria-invalid={!!error || props["aria-invalid"]}
              onKeyDown={(event) => {
                onKeyDown?.(event);
                if (
                  !event.defaultPrevented &&
                  ["ArrowDown", "ArrowUp"].includes(event.key)
                ) {
                  event.preventDefault();
                  toggle(true);
                }
              }}
            >
              <span id={uid + "-value"} key={summary} data-empty={!path.length}>
                {summary}
              </span>
              <IconMorph
                name="chevron"
                active={!blocked && (open ?? local)}
                size={16}
              />
            </ButtonBase>
          }
        >
          <div className={ui.stack} data-size={size}>
            {searchable && (
              <SearchFrame filled={!!query}>
                <Input
                  type="search"
                  variant="soft"
                  size={size}
                  aria-label={"Search " + label}
                  placeholder="Search…"
                  value={query}
                  onChange={(event) => search(event.target.value)}
                  onKeyDown={(event) => {
                    if (
                      event.key === "ArrowDown" &&
                      !event.nativeEvent.isComposing
                    ) {
                      event.preventDefault();
                      tree.current
                        ?.querySelector<HTMLElement>(
                          '[role=treeitem][tabindex="0"]',
                        )
                        ?.focus();
                    }
                  }}
                />
              </SearchFrame>
            )}
            {items.length ? (
              <TreeView
                key={filter}
                ref={tree}
                nodes={items}
                aria-label={label}
                variant="plain"
                size={size}
                value={selected}
                onChange={choose}
                expanded={filter ? undefined : expanded}
                defaultExpanded={matches}
                onExpandedChange={filter ? undefined : expand}
              />
            ) : (
              <span role="status" className={ui.hint}>
                {emptyMessage}
              </span>
            )}
          </div>
        </Popover>
        {clearable && selected && !blocked && (
          <Button
            size="sm"
            iconOnly
            variant="ghost"
            aria-label="Clear selection"
            onClick={() => choose(null)}
          >
            <CloseMark size={15} />
          </Button>
        )}
      </div>
      {name && (
        <input
          type="hidden"
          form={props.form}
          name={name}
          value={selected ?? ""}
          disabled={disabled || loading}
        />
      )}
      <Feedback error={error}>
        {hint && (
          <span
            className={error ? ui.error : ui.hint}
            role={error ? "alert" : undefined}
            id={uid + "-hint"}
          >
            {hint}
          </span>
        )}
      </Feedback>
    </div>
  );
}
