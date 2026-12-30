"use client";
import { Tooltip } from "../../primitives/tooltip/tooltip";
import {
  Fragment,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentPropsWithRef,
} from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowDown01Icon,
  ArrowUp01Icon,
  UnfoldLessIcon,
  UnfoldMoreIcon,
} from "@hugeicons/core-free-icons";
import { TreeView, type TreeNode } from "../../primitives/tree-view/tree-view";
import { IconMorph } from "../../primitives/icon-morph/icon-morph";
import { Button, InsetButton } from "../../primitives/button/button";
import { SearchInput } from "../../components/search-input/search-input";
import { CopyButton } from "../../components/copy-button/copy-button";
import { SmoothFace } from "../../foundation/smooth-face";
import type { ControlSize } from "../../foundation/field";
import {
  useValue,
  ContentNotice,
  type ContentState,
} from "../../foundation/content";
import ui from "../../foundation/surface.module.css";
import s from "./json-viewer.module.css";

export type JsonViewerProps = Omit<
  ComponentPropsWithRef<"div">,
  "onSelect" | "children"
> &
  ContentState & {
    data: unknown;
    size?: ControlSize;
    rootName?: string;
    variant?: "outline" | "plain" | "soft";
    expanded?: readonly string[];
    defaultExpanded?: readonly string[];
    onExpandedChange?: (paths: string[]) => void;
    pageSize?: number;
    maxHeight?: number | string;
    searchable?: boolean;
    query?: string;
    defaultQuery?: string;
    onQueryChange?: (text: string) => void;
    copyable?: boolean;
    writeText?: (text: string) => Promise<void>;
    onSelect?: (path: string, value: unknown) => void;
  };

type DataEntry = TreeNode & {
  data: unknown;
  summary: string;
  kind: string;
  /** Children in the source, including any beyond the current page. */
  count: number;
  depth: number;
  parent?: string;
  inArray?: boolean;
  moreFor?: string;
};
export function jsonPath(path: string, key: string, array: boolean) {
  return (
    path +
    (array
      ? "[" + key + "]"
      : /^[a-z_$][\w$]*$/i.test(key)
        ? "." + key
        : "[" + JSON.stringify(key) + "]")
  );
}
function stringify(data: unknown, pretty = false) {
  try {
    return JSON.stringify(data, null, pretty ? 2 : undefined) ?? String(data);
  } catch {
    return "[Unserializable]";
  }
}
const kindOf = (value: unknown) =>
  value === null ? "null" : Array.isArray(value) ? "array" : typeof value;
const plural = (n: number, kind: string) =>
  n + (kind === "array" ? " item" : " key") + (n === 1 ? "" : "s");

export function jsonTree(
  data: unknown,
  root: string,
  query: string,
  pages: Map<string, number>,
  pageSize: number,
) {
  const entries = new Map<string, DataEntry>(),
    ancestors = new Set<object>(),
    branches: string[] = [],
    // Rows that contain the text themselves, in reading order.
    matches: string[] = [];
  const search = query.trim().toLocaleLowerCase();
  const has = (text: string) => text.toLocaleLowerCase().includes(search);
  function visit(
    value: unknown,
    label: string,
    id: string,
    place: { parent?: string; depth: number; inArray?: boolean },
    // Children of a matching key stay available for context.
    context: boolean,
  ): { node: DataEntry; hit: boolean } | null {
    const obj = value !== null && typeof value === "object" ? value : null;
    const array = Array.isArray(obj),
      cycle = obj && ancestors.has(obj);
    const keys = obj && !cycle ? Object.keys(obj) : [];
    const count = keys.length,
      limit = Math.max(1, pageSize) * (pages.get(id) ?? 1);
    const summary = cycle
      ? "[Circular]"
      : obj
        ? array
          ? "[" + count + "]"
          : "{" + count + "}"
        : stringify(value);
    // Match a real key or a value. The root name and counts are only labels.
    const own =
      !!search &&
      ((place.parent !== undefined && has(label)) ||
        ((!obj || !!cycle) && has(summary)));
    if (own) matches.push(id);
    const children: TreeNode[] = [];
    let hidden = 0,
      inside = false;
    if (obj && !cycle) {
      ancestors.add(obj);
      for (const [i, key] of keys.entries()) {
        if (!search && i >= limit) {
          hidden = count - limit;
          break;
        }
        const child = visit(
          (obj as Record<string, unknown>)[key],
          key,
          jsonPath(id, key, array),
          { parent: id, depth: place.depth + 1, inArray: array },
          own || context,
        );
        if (!child) continue;
        inside ||= child.hit;
        if (search && !child.hit && i >= limit) hidden++;
        else children.push(child.node);
      }
      ancestors.delete(obj);
      if (hidden) {
        const more: DataEntry = {
          id: "more:" + id,
          label: "Show " + Math.min(pageSize, hidden) + " more",
          data: null,
          summary: "",
          kind: "more",
          count: hidden,
          depth: place.depth + 1,
          parent: id,
          moreFor: id,
        };
        children.push(more);
        entries.set(more.id, more);
      }
    }
    if (search && !own && !inside && !context) return null;
    // While searching, open only the way to a match.
    if (children.length && (!search || inside)) branches.push(id);
    const node: DataEntry = {
      id,
      label,
      children,
      data: value,
      summary,
      kind: cycle ? "circular" : kindOf(value),
      count,
      ...place,
    };
    entries.set(id, node);
    return { node, hit: own || inside };
  }
  const top = visit(data, root, root, { depth: 0 }, false);
  return { nodes: top ? [top.node] : [], entries, branches, matches };
}

/** Marks each occurrence of the query without changing the text. */
function Found({ text, query }: { text: string; query: string }) {
  const search = query.trim().toLocaleLowerCase(),
    lower = text.toLocaleLowerCase();
  // Some letters change length when lowercased, which would shift the marks.
  if (!search || lower.length !== text.length || !lower.includes(search))
    return text;
  const parts = [];
  let from = 0;
  for (
    let at = lower.indexOf(search);
    at >= 0;
    at = lower.indexOf(search, from)
  ) {
    parts.push(
      text.slice(from, at),
      <mark key={at}>{text.slice(at, at + search.length)}</mark>,
    );
    from = at + search.length;
  }
  return [...parts, text.slice(from)];
}

/** A closed branch names its first keys so it can be read without opening it. */
function peek(entry: DataEntry) {
  if (!entry.count || entry.kind === "circular") return "";
  if (entry.kind === "array") {
    const list = (entry.data as unknown[]).slice(0, 4);
    if (list.some((v) => v !== null && typeof v === "object")) return "";
    return list.map((v) => stringify(v)).join(", ");
  }
  return Object.keys(entry.data as object)
    .slice(0, 5)
    .join(", ");
}

export function JsonViewer({
  data,
  size = "md",
  variant = "outline",
  rootName = "root",
  expanded,
  defaultExpanded = [rootName],
  onExpandedChange,
  pageSize = 40,
  maxHeight = 300,
  searchable = true,
  query,
  defaultQuery = "",
  onQueryChange,
  copyable = true,
  writeText,
  onSelect,
  loading,
  error,
  onRetry,
  emptyMessage = "No data",
  className = "",
  ...props
}: JsonViewerProps) {
  const [search, update] = useValue(query, defaultQuery, onQueryChange);
  const [pages, setPages] = useState(new Map<string, number>());
  const [selected, select] = useState(rootName);
  const tree = useMemo(
    () => jsonTree(data, rootName, search, pages, pageSize),
    [data, rootName, search, pages, pageSize],
  );
  const [open, change] = useValue<readonly string[]>(
    expanded,
    defaultExpanded,
    (next) => onExpandedChange?.([...next]),
  );
  const [filterOpen, setFilter] = useState<{ query: string; ids: string[] }>();
  const filtered = !!search.trim();
  const ids = filtered
    ? filterOpen?.query === search
      ? filterOpen.ids
      : tree.branches
    : open;
  const set = (next: string[]) =>
    filtered ? setFilter({ query: search, ids: next }) : change(next);
  const current = tree.entries.get(selected) ?? tree.nodes[0];
  const all = tree.branches.every((id) => ids.includes(id));
  const trail: DataEntry[] = [];
  for (
    let step = current;
    step;
    step = step.parent === undefined ? undefined : tree.entries.get(step.parent)
  )
    trail.unshift(step);

  // Jumping from the search or the path can target a row outside the viewport.
  const view = useRef<HTMLDivElement>(null);
  const [jump, follow] = useState(0);
  useEffect(() => {
    if (!jump) return;
    const list = view.current,
      row = list?.querySelector<HTMLElement>('[aria-selected="true"]');
    if (!list || !row) return;
    // Scroll the tree alone. scrollIntoView would also move the host page.
    const a = list.getBoundingClientRect(),
      b = row.getBoundingClientRect();
    if (b.top < a.top) list.scrollTop -= a.top - b.top + b.height;
    else if (b.bottom > a.bottom)
      list.scrollTop += b.bottom - a.bottom + b.height;
  }, [jump]);
  function go(id: string) {
    const entry = tree.entries.get(id);
    if (!entry) return;
    const path: string[] = [];
    let up = entry.parent;
    while (up !== undefined) {
      path.push(up);
      up = tree.entries.get(up)?.parent;
    }
    if (path.some((step) => !ids.includes(step)))
      set([...new Set([...ids, ...path])]);
    select(id);
    follow((n) => n + 1);
    onSelect?.(id, entry.data);
  }
  const at = tree.matches.indexOf(selected);
  function step(by: 1 | -1) {
    const { matches } = tree;
    if (!matches.length) return;
    go(
      matches[
        at < 0
          ? by > 0
            ? 0
            : matches.length - 1
          : (at + by + matches.length) % matches.length
      ]!,
    );
  }
  const container = current && ["array", "object"].includes(current.kind);
  return (
    <div
      {...props}
      className={[ui.box, s.frame, className].join(" ")}
      data-size={size}
      data-variant={variant}
      aria-busy={loading}
    >
      {variant !== "plain" && <SmoothFace />}
      {loading || error || data === undefined ? (
        <ContentNotice {...{ loading, error, onRetry, emptyMessage }} />
      ) : (
        <>
          {(searchable || tree.branches.length > 0) && (
            <div className={s.tools}>
              {searchable && (
                <div className={s.search}>
                  <SearchInput
                    label="Find keys or values"
                    hideLabel
                    size="sm"
                    placeholder="Find keys or values"
                    value={search}
                    onKeyDown={(e) => {
                      if (e.key !== "Enter" || e.nativeEvent.isComposing)
                        return;
                      e.preventDefault();
                      step(e.shiftKey ? -1 : 1);
                    }}
                    onChange={(text) => {
                      setFilter(undefined);
                      update(text);
                    }}
                  />
                </div>
              )}
              {filtered && (
                <>
                  <span role="status" className={s.count}>
                    {!tree.matches.length
                      ? "0 found"
                      : at < 0
                        ? tree.matches.length + " found"
                        : at + 1 + " of " + tree.matches.length}
                  </span>
                  {(["Previous match", "Next match"] as const).map(
                    (label, i) => (
                      <Button
                        key={label}
                        size="sm"
                        variant="ghost"
                        iconOnly
                        aria-label={label}
                        disabled={!tree.matches.length}
                        onClick={() => step(i ? 1 : -1)}
                      >
                        <HugeiconsIcon
                          aria-hidden
                          icon={i ? ArrowDown01Icon : ArrowUp01Icon}
                        />
                      </Button>
                    ),
                  )}
                </>
              )}
              {!filtered && !!tree.branches.length && (
                <Button
                  variant="ghost"
                  size="sm"
                  className={s.unfold}
                  onClick={() => set(all ? [] : tree.branches)}
                >
                  <IconMorph
                    active={all}
                    size="button"
                    icons={[
                      <HugeiconsIcon key="more" icon={UnfoldMoreIcon} />,
                      <HugeiconsIcon key="less" icon={UnfoldLessIcon} />,
                    ]}
                  />
                  {all ? "Collapse all" : "Expand all"}
                </Button>
              )}
            </div>
          )}
          <TreeView
            ref={view}
            nodes={tree.nodes}
            variant="plain"
            size={size}
            // Paths and punctuation read left to right in every locale.
            dir="ltr"
            className={s.tree}
            style={{ maxHeight }}
            aria-label="JSON"
            showIcons={false}
            expanded={ids}
            onExpandedChange={set}
            value={current?.id}
            expandOnSelect
            emptyMessage={"Nothing matches “" + search.trim() + "”"}
            onChange={(id) => {
              const row = tree.entries.get(id);
              if (!row) return;
              const path = row.moreFor;
              if (path !== undefined) {
                setPages(new Map(pages).set(path, (pages.get(path) ?? 1) + 1));
                return;
              }
              select(id);
              onSelect?.(id, row.data);
            }}
            renderLabel={(node) => {
              const entry = tree.entries.get(node.id)!;
              const guide = (
                <span
                  aria-hidden
                  className={s.guide}
                  style={{ width: Math.min(entry.depth * 16, 112) }}
                />
              );
              if (entry.moreFor !== undefined)
                return (
                  <span className={s.more}>
                    {guide}
                    {node.label}
                  </span>
                );
              const branch = entry.kind === "array" || entry.kind === "object";
              const hint =
                branch && !ids.includes(entry.id) ? peek(entry) : undefined;
              return (
                <code className={s.code}>
                  {guide}
                  <span
                    className={entry.inArray ? s.index : s.key}
                    data-root={entry.parent === undefined || undefined}
                  >
                    <Found
                      text={node.label}
                      query={entry.parent === undefined ? "" : search}
                    />
                    <span className={s.colon}>{": "}</span>
                  </span>
                  {branch ? (
                    <>
                      <span className={s.size}>
                        {entry.count
                          ? plural(entry.count, entry.kind)
                          : entry.kind === "array"
                            ? "[ ]"
                            : "{ }"}
                      </span>
                      {hint && (
                        <span aria-hidden className={s.peek}>
                          {hint}
                        </span>
                      )}
                    </>
                  ) : (
                    <span className={s.value} data-kind={entry.kind}>
                      <Found text={entry.summary} query={search} />
                    </span>
                  )}
                </code>
              );
            }}
          />
          {current && (
            <div className={s.inspector}>
              <nav aria-label="Selected path" dir="ltr" className={s.path}>
                {trail.map((entry, i) => {
                  const last = i === trail.length - 1;
                  return (
                    <Fragment key={entry.id}>
                      {i > 0 && (
                        <HugeiconsIcon
                          aria-hidden
                          icon={ArrowDown01Icon}
                          size={12}
                          className={s.divider}
                        />
                      )}
                      <Tooltip content={entry.id}>
                        <InsetButton
                          radius={6}
                          className={s.crumb}

                          aria-current={last ? "location" : undefined}
                          onClick={() => go(entry.id)}
                        >
                          <span>{entry.label}</span>
                        </InsetButton>
                      </Tooltip>
                    </Fragment>
                  );
                })}
              </nav>
              <div className={s.detail}>
                <span className={s.kind} data-kind={current.kind}>
                  {current.kind}
                </span>
                {container ? (
                  <span className={s.size}>
                    {plural(current.count, current.kind)}
                  </span>
                ) : (
                  <code
                    data-nook-scroll=""
                    dir="ltr"
                    className={s.full}
                    data-kind={current.kind}
                  >
                    {current.kind === "string"
                      ? (current.data as string) || "Empty string"
                      : current.summary}
                  </code>
                )}
              </div>
              {copyable && (
                <div className={s.copy}>
                  <CopyButton
                    key={"path" + current.id}
                    size="sm"
                    label="Copy path"
                    value={current.id}
                    writeText={writeText}
                  />
                  <CopyButton
                    key={"data" + current.id}
                    size="sm"
                    label="Copy value"
                    value={stringify(current.data, true)}
                    writeText={writeText}
                  />
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
