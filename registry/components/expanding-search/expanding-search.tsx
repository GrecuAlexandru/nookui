"use client";
import { Input } from "../../primitives/input/input";
import { IconMorph } from "../../primitives/icon-morph/icon-morph";
import { useFitWidth, type WidthMode } from "../../foundation/fit-width";
import { useControl } from "../../foundation/use-control";
import { SmoothFace } from "../../foundation/smooth-face";
import ui from "../../foundation/surface.module.css";
import s from "../../foundation/editing.module.css";
import type { ControlSize } from "../../foundation/field";
import "../../foundation/tokens.css";
import { Button } from "../../primitives/button/button";
import {
  useState,
  useRef,
  useEffect,
  useLayoutEffect,
  type ComponentPropsWithRef,
  type ReactNode,
} from "react";
import { motion } from "motion/react";
import { transitionFor, useReducedMotion } from "../../foundation/motion";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Search01Icon,
  Cancel01Icon,
  ArrowLeft01Icon,
} from "@hugeicons/core-free-icons";
import {
  type Suggestion,
  filterSuggestions,
  useSuggestions,
  Suggestions,
} from "../../foundation/suggestions";
import m from "./expanding-search.module.css";
export type SearchItem = Suggestion;
export type ExpandingSearchProps = Omit<
  ComponentPropsWithRef<"input">,
  | "type"
  | "size"
  | "value"
  | "defaultValue"
  | "onChange"
  | "onSelect"
  | "children"
  | "results"
> & {
  widthMode?: WidthMode;
  label: string;
  items: readonly SearchItem[];
  suggestions?: readonly SearchItem[];
  suggestionsLabel?: string;
  maxResults?: number;
  value?: string;
  defaultValue?: string;
  onChange?: (v: string) => void;
  onSelect?: (item: SearchItem) => void;
  expanded?: boolean;
  defaultExpanded?: boolean;
  onExpandedChange?: (open: boolean) => void;
  anchor?: "start" | "center" | "end";
  expandedWidth?: number;
  size?: ControlSize;
  loading?: boolean;
  empty?: ReactNode;
  filter?: (items: readonly SearchItem[], q: string) => readonly SearchItem[];
  collapseOnSelect?: boolean;
  error?: string;
};
export function ExpandingSearch({
  widthMode = "fill",
  label,
  items,
  suggestions = [],
  suggestionsLabel = "Recent",
  maxResults = 6,
  value,
  defaultValue = "",
  onChange,
  onSelect,
  expanded,
  defaultExpanded = false,
  onExpandedChange,
  anchor = "start",
  expandedWidth = 360,
  size = "md",
  loading,
  empty = "No matches",
  filter = filterSuggestions,
  collapseOnSelect = true,
  error,
  ref,
  placeholder = "Search…",
  ...props
}: ExpandingSearchProps) {
  const measure = useFitWidth(widthMode);
  const [local, set] = useState(defaultExpanded),
    [focused, trackFocus] = useState(false),
    open = expanded ?? local,
    [q, write, input] = useControl<string, HTMLInputElement>(
      value,
      defaultValue,
      ref,
    ),
    root = useRef<HTMLDivElement>(null),
    btn = useRef<HTMLButtonElement>(null),
    focus = useRef(false),
    reduced = useReducedMotion();
  function expand(next: boolean, restore = false) {
    focus.current = next || restore;
    set(next);
    onExpandedChange?.(next);
  }
  function change(v: string) {
    write(v);
    onChange?.(v);
  }
  const results = q.trim()
    ? filter(items, q)
    : suggestions.map((o) => ({ ...o, group: o.group ?? suggestionsLabel }));
  const menu = useSuggestions(
    loading || error ? [] : results.slice(0, maxResults),
    (o) => {
      change(o.label);
      onSelect?.(o);
      if (collapseOnSelect) expand(false, true);
    },
  );
  const list =
    open &&
    focused &&
    !props.disabled &&
    !props.readOnly &&
    !!(q || results.length || error || loading);
  useLayoutEffect(() => {
    if (focus.current) {
      (open ? input : btn).current?.focus({ preventScroll: true });
      focus.current = false;
    }
  }, [open, input]);
  useEffect(() => {
    if (!open || !focused) return;
    function outside(e: PointerEvent) {
      if (!root.current?.contains(e.target as Node)) {
        const focusedElement = document.activeElement;
        if (
          focusedElement instanceof HTMLElement &&
          root.current?.contains(focusedElement)
        )
          focusedElement.blur();
        set(false);
        trackFocus(false);
        onExpandedChange?.(false);
      }
    }
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open, focused, onExpandedChange]);
  return (
    <div
      ref={root}
      className={m.root}
      style={{ justifyContent: anchor }}
      data-anchor={anchor}
      data-size={size}
      onFocus={() => trackFocus(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) trackFocus(false);
        if (
          open &&
          e.relatedTarget &&
          !e.currentTarget.contains(e.relatedTarget)
        )
          expand(false);
      }}
      onKeyDown={(e) => {
        if (open && e.key === "Escape") {
          e.preventDefault();
          e.stopPropagation();
          if (q) change("");
          else expand(false, true);
        }
      }}
    >
      <motion.div
        initial={false}
        animate={{
          width: open ? expandedWidth : { sm: 32, md: 38, lg: 44 }[size],
        }}
        transition={transitionFor("toggle", reduced)}
        className={[ui.stack, m.box].join(" ")}
        data-size={size}
        data-width={widthMode}
        data-open={open}
      >
        <span
          ref={measure}
          className={[s.probe, m.probe].join(" ")}
          data-value={q || placeholder}
          aria-hidden
        />
        <div
          className={[ui.field, m.shell].join(" ")}
          data-disabled={props.disabled}
          aria-invalid={open && !!error}
        >
          <SmoothFace />
          <Button
            ref={btn}
            aria-label={open ? "Close search" : label}
            aria-expanded={open}
            variant="ghost"
            className={m.toggle}
            iconOnly
            size={size}
            disabled={props.disabled}
            onClick={() => {
              menu.set(undefined);
              expand(!open, open);
            }}
          >
            <IconMorph
              active={open}
              size="button"
              icons={[
                <HugeiconsIcon icon={Search01Icon} strokeWidth={1.75} />,
                <HugeiconsIcon icon={ArrowLeft01Icon} strokeWidth={1.75} />,
              ]}
            />
          </Button>
          <div className={m.entry} hidden={!open}>
            <Input
              variant="inset"
              {...props}

              placeholder={placeholder}
              ref={input}
              role="combobox"
              autoComplete={props.autoComplete ?? "off"}
              aria-autocomplete="list"
              aria-label={label}
              aria-expanded={list}
              aria-invalid={!!error}
              {...(list ? menu.attrs : {})}
              value={q}
              onChange={(e) => change(e.target.value)}
              onKeyDown={(e) => {
                props.onKeyDown?.(e);
                if (!e.defaultPrevented && list) menu.key(e);
              }}
            />
            {q && (
              <Button
                aria-label="Clear search"
                className={m.clear}
                onMouseDown={(e) => e.preventDefault()}
                disabled={props.disabled || props.readOnly}
                size="sm"
                variant="ghost"
                iconOnly
                onClick={() => {
                  change("");
                  input.current?.focus();
                }}
              >
                <HugeiconsIcon icon={Cancel01Icon} />
              </Button>
            )}
          </div>
        </div>
        {list && (
          <div className={[s.surface, m.list].join(" ")}>
            <SmoothFace />
            <Suggestions
              menu={menu}
              label={label}
              loading={loading}
              empty={
                error ? (
                  <span role="alert" className={s.danger}>
                    {error}
                  </span>
                ) : (
                  empty
                )
              }
            />
          </div>
        )}
      </motion.div>
    </div>
  );
}
