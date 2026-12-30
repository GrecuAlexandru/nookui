"use client";
import {
  useState,
  useId,
  type ReactNode,
  type KeyboardEvent,
  useLayoutEffect,
  useRef,
} from "react";
import { SelectionTick } from "./selection-menu";
import { SmoothFace } from "./smooth-face";
import s from "./suggestions.module.css";
export type Suggestion = {
  value: string;
  label: string;
  group?: string;
  icon?: ReactNode;
  meta?: string;
  disabled?: boolean;
  keywords?: string | readonly string[];
};
export function filterSuggestions<T extends Suggestion>(
  items: readonly T[],
  query: string,
) {
  const terms = query.trim().toLowerCase().split(/\s+/);
  return items.filter((o) => {
    const text = [o.label, o.meta, o.group, o.keywords, o.value]
      .join(" ")
      .toLowerCase();
    return terms.every((q) => text.includes(q));
  });
}
export function useSuggestions<T extends Suggestion>(
  items: readonly T[],
  onPick: (o: T) => void,
  initial?: string,
) {
  const [hover, set] = useState<string | undefined>(),
    id = useId(),
    enabled = items.filter((o) => !o.disabled);
  const [previous, remember] = useState(items.map((o) => o.value).join("\0"));
  const signature = items.map((o) => o.value).join("\0");
  if (signature !== previous) {
    remember(signature);
    set(undefined);
  }
  const active =
    enabled.find((o) => o.value === (hover ?? initial)) ?? enabled[0];
  const index = active ? items.indexOf(active) : -1;
  function key(e: KeyboardEvent, edges = false) {
    if (e.nativeEvent.isComposing) return;
    const i = active ? enabled.indexOf(active) : -1;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      set(
        enabled[
          (i + (e.key === "ArrowDown" ? 1 : -1) + enabled.length) %
            enabled.length
        ]?.value,
      );
    } else if (edges && (e.key === "Home" || e.key === "End")) {
      e.preventDefault();
      set(enabled.at(e.key === "Home" ? 0 : -1)?.value);
    } else if (e.key === "Enter" && active) {
      e.preventDefault();
      onPick(active);
    }
  }
  return {
    id,
    index,
    items,
    onPick,
    set,
    key,
    attrs: {
      "aria-controls": id,
      "aria-activedescendant": index < 0 ? undefined : id + "-" + index,
    },
  };
}
export function Suggestions<T extends Suggestion>({
  menu,
  label,
  selected,
  empty = "No matches",
  loading,
  maxHeight = 240,
}: {
  menu: ReturnType<typeof useSuggestions<T>>;
  label: string;
  selected?: string;
  empty?: ReactNode;
  loading?: boolean;
  maxHeight?: number | string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const { id, index, items, onPick, set } = menu;
  const marker = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const list = ref.current,
      row = document.getElementById(id + "-" + index);
    if (!list || !row) return;
    if (marker.current) {
      marker.current.style.translate = "0 " + row.offsetTop + "px";
      marker.current.style.height = row.offsetHeight + "px";
    }
    const box = list.getBoundingClientRect(),
      r = row.getBoundingClientRect();
    if (r.top < box.top) list.scrollTop -= box.top - r.top + 4;
    else if (r.bottom > box.bottom) list.scrollTop += r.bottom - box.bottom + 4;
  }, [id, index, items.length]);
  return (
    <div
      data-nook-scroll=""
      id={id}
      ref={ref}
      className={s.list}
      role="listbox"
      aria-label={label}
      aria-busy={loading}
      style={{ maxHeight }}
    >
      {index >= 0 && (
        <div aria-hidden className={s.marker} ref={marker}>
          <SmoothFace radius={8} />
        </div>
      )}
      {loading || items.length === 0 ? (
        <div className={s.message} role="status">
          {loading ? "Loading…" : empty}
        </div>
      ) : (
        items.map((o, i) => (
          <div key={o.value} role="presentation">
            {o.group && items[i - 1]?.group !== o.group && (
              <div className={s.caption}>{o.group}</div>
            )}
            <div
              className={s.option}
              role="option"
              id={id + "-" + i}
              aria-selected={selected === o.value}
              aria-disabled={o.disabled}
              data-active={index === i}
              onPointerMove={(e) => {
                if (!o.disabled && e.pointerType === "mouse") set(o.value);
              }}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                if (!o.disabled) onPick(o);
              }}
            >
              {o.icon}
              <span className={s.label}>{o.label}</span>
              {o.meta && <small>{o.meta}</small>}
              {selected != null && <SelectionTick className={s.check} />}
            </div>
          </div>
        ))
      )}
    </div>
  );
}
