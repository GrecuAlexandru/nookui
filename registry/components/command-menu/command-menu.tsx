"use client";
import "../../foundation/tokens.css";
import { MenuMotion } from "../../foundation/menu-motion";
import s from "./command-menu.module.css";
import ui from "../../foundation/surface.module.css";
import { useState, useId, type ReactNode } from "react";
import { Dialog, type DialogProps } from "../../primitives/dialog/dialog";
import { Input } from "../../primitives/input/input";
import { SearchFrame } from "../../foundation/feedback";
import { ShortcutHint } from "../../foundation/keycap";
import { Spinner } from "../../primitives/spinner/spinner";
export type Command = {
  id: string;
  label: string;
  description?: ReactNode;
  keywords?: string[];
  group?: string;
  icon?: ReactNode;
  shortcut?: string;
  disabled?: boolean;
  onSelect?: () => void;
};
export type CommandMenuProps = Omit<
  DialogProps,
  "children" | "title" | "side"
> & {
  items: readonly Command[];
  title?: string;
  placeholder?: string;
  loading?: boolean;
  emptyMessage?: ReactNode;
  onAction?: (id: string) => void;
  onQueryChange?: (query: string) => void;
  query?: string;
  match?: "contains" | "fuzzy";
  recentIds?: readonly string[];
  recentLabel?: string;
  searchShortcut?: string;
  renderItem?: (item: Command, active: boolean) => ReactNode;
  filter?: (item: Command, q: string) => boolean;
};
// Keep the host’s order inside each group. Fuzzy matching admits omissions
// within a label or keyword without joining unrelated fields into a match.
function matches(item: Command, query: string, fuzzy: boolean) {
  const values = [item.label, item.group ?? "", ...(item.keywords ?? [])];
  if (!fuzzy) return values.join(" ").toLowerCase().includes(query);
  return values.some((value) => {
    const source = value.toLowerCase();
    let from = 0;
    for (const letter of query) {
      const index = source.indexOf(letter, from);
      if (index < 0) return false;
      from = index + letter.length;
    }
    return true;
  });
}
export function CommandMenu({
  items,
  title = "Commands",
  placeholder = "Search commands…",
  loading,
  emptyMessage = "No commands found",
  onAction,
  onQueryChange,
  filter,
  query,
  match = "contains",
  recentIds,
  recentLabel = "Recent",
  searchShortcut,
  renderItem,
  open,
  defaultOpen = false,
  onOpenChange,
  ...props
}: CommandMenuProps) {
  const [local, set] = useState(defaultOpen),
    [draft, edit] = useState(""),
    [index, move] = useState(0);
  const list = useId();
  const q = query ?? draft;
  const term = q.trim().toLowerCase();
  const matchesQuery = loading
    ? []
    : items.filter((item) =>
        filter ? filter(item, q) : matches(item, term, match === "fuzzy"),
      );
  const recent = !term && recentIds?.length ? new Set(recentIds) : undefined;
  const results = recent
    ? [
        ...Array.from(recent, (id) =>
          matchesQuery.find((item) => item.id === id),
        ).filter((item): item is Command => !!item),
        ...matchesQuery.filter((item) => !recent.has(item.id)),
      ]
    : matchesQuery;
  const group = (item?: Command) =>
    item && recent?.has(item.id) ? recentLabel : item?.group;
  const enabled = results.filter((i) => !i.disabled);
  const active = enabled[index] ?? enabled[0];
  function display(v: boolean) {
    set(v);
    onOpenChange?.(v);
    if (!v) {
      edit("");
      move(0);
      onQueryChange?.("");
    }
  }
  function choose(i: Command) {
    if (!i.disabled) {
      i.onSelect?.();
      onAction?.(i.id);
      display(false);
    }
  }
  return (
    <Dialog
      {...props}
      open={open ?? local}
      onOpenChange={display}
      title={title}
    >
      <div className={ui.stack + " " + s.commands}>
        <SearchFrame filled={!!q}>
          <Input
            aria-label={title}
            size="md"
            style={{ paddingInlineEnd: !q && searchShortcut ? 60 : undefined }}
            role="combobox"
            aria-autocomplete="list"
            aria-expanded
            aria-controls={list}
            aria-activedescendant={
              active ? list + results.indexOf(active) : undefined
            }
            autoFocus
            placeholder={placeholder}
            value={q}
            onChange={(event) => {
              edit(event.target.value);
              move(0);
              onQueryChange?.(event.target.value);
            }}
            onKeyDown={(e) => {
              if (e.nativeEvent.isComposing) return;
              if (e.key === "Enter" && active) {
                e.preventDefault();
                choose(active);
              }
              if (
                (e.key === "ArrowDown" || e.key === "ArrowUp") &&
                enabled.length
              ) {
                e.preventDefault();
                const j =
                  (enabled.indexOf(active!) +
                    (e.key === "ArrowDown" ? 1 : -1) +
                    enabled.length) %
                  enabled.length;
                move(j);
                document
                  .getElementById(list + results.indexOf(enabled[j]!))
                  ?.scrollIntoView({ block: "nearest" });
              }
            }}
          />
          {!q && searchShortcut && (
            <ShortcutHint className={s.searchHint}>
              {searchShortcut}
            </ShortcutHint>
          )}
        </SearchFrame>
        <MenuMotion>
          <div
            data-nook-scroll=""
            className={s.results}
            role="listbox"
            aria-label={title}
            aria-busy={loading}
            id={list}
          >
            {results.map((i, k) => (
              <div key={i.id} role="presentation" className={s.item}>
                {group(i) && group(i) !== group(results[k - 1]) && (
                  <div className={s.group}>{group(i)}</div>
                )}
                <div
                  id={list + k}
                  role="option"
                  aria-selected={i === active}
                  data-active={i === active}
                  aria-disabled={i.disabled}
                  data-disabled={i.disabled || undefined}
                  className={ui.option}
                  onMouseMove={() => !i.disabled && move(enabled.indexOf(i))}
                  onClick={() => choose(i)}
                >
                  {renderItem ? (
                    renderItem(i, i === active)
                  ) : (
                    <>
                      {i.icon}
                      <span className={s.label}>
                        {i.label}
                        {i.description && (
                          <span className={ui.hint}>{i.description}</span>
                        )}
                      </span>
                      {i.shortcut && (
                        <ShortcutHint className={s.shortcut}>
                          {i.shortcut}
                        </ShortcutHint>
                      )}
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </MenuMotion>
        {!results.length && (
          <div
            key={loading ? "loading" : "empty"}
            role="status"
            className={s.status + " " + ui.enter}
          >
            {loading && <Spinner size="sm" aria-hidden />}
            {loading ? "Loading…" : emptyMessage}
          </div>
        )}
      </div>
    </Dialog>
  );
}
