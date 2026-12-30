"use client";
import { IconMorph } from "../../foundation/icon-morph";
import { useFitWidth, type WidthMode } from "../../foundation/fit-width";
import { useControl } from "../../foundation/use-control";
import { SmoothFace } from "../../foundation/smooth-face";
import ui from "../../foundation/surface.module.css";
import s from "../../foundation/editing.module.css";
import type { ControlSize } from "../../foundation/field";
import "../../foundation/tokens.css";
import { Popover } from "radix-ui";
import {
  useId,
  useState,
  useRef,
  type ComponentPropsWithRef,
  type ReactNode,
} from "react";
import { usePortalTheme } from "../../foundation/use-control";
import overlay from "../../foundation/overlay.module.css";
import {
  type Suggestion,
  filterSuggestions,
  useSuggestions,
  Suggestions,
} from "../../foundation/suggestions";
import { HugeiconsIcon } from "@hugeicons/react";
import { Search01Icon } from "@hugeicons/core-free-icons";
import m from "./morph-select.module.css";
export type MorphOption = Suggestion;
export type MorphSelectProps = Omit<
  ComponentPropsWithRef<"button">,
  "value" | "defaultValue" | "onChange" | "children" | "name"
> & {
  widthMode?: WidthMode;
  label: string;
  hideLabel?: boolean;
  size?: ControlSize;
  items: readonly (
    MorphOption | { label: string; options: readonly MorphOption[] }
  )[];
  value?: string | null;
  defaultValue?: string | null;
  onChange?: (value: string, item: MorphOption) => void;
  placeholder?: string;
  searchable?: boolean | "auto";
  searchPlaceholder?: string;
  panelWidth?: number;
  maxListHeight?: number;
  align?: "start" | "end";
  name?: string;
  variant?: "outline" | "soft" | "ghost" | "surface";
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  loading?: boolean;
  empty?: ReactNode;
  error?: string;
  description?: string;
  renderValue?: (o: MorphOption) => ReactNode;
};
export function MorphSelect({
  widthMode = "content",
  label,
  hideLabel,
  items,
  value,
  defaultValue = null,
  onChange,
  placeholder = "Select…",
  size = "md",
  searchable = "auto",
  searchPlaceholder = "Search…",
  align = "start",
  name,
  panelWidth,
  maxListHeight,
  open,
  defaultOpen = false,
  onOpenChange,
  loading,
  empty,
  variant = "outline",
  error,
  description,
  renderValue,
  className,
  ref,
  id,
  ...props
}: MorphSelectProps) {
  const measure = useFitWidth(widthMode);
  const [current, set, node] = useControl<string | null, HTMLButtonElement>(
    value,
    defaultValue,
    ref,
    { form: props.form },
  );
  const [local, show] = useState(defaultOpen),
    [q, query] = useState(""),
    [theme, attach] = usePortalTheme(),
    uid = useId(),
    picker = useRef<HTMLInputElement>(null);
  const options = items.flatMap((item) =>
      "options" in item
        ? item.options.map((o) => ({ ...o, group: item.label }))
        : [item],
    ),
    selected = options.find((o) => o.value === current),
    visible = (open ?? local) && !props.disabled,
    search = searchable === "auto" ? options.length > 6 : searchable;
  function toggle(next: boolean) {
    show(next);
    onOpenChange?.(next);
    query("");
  }
  const menu = useSuggestions(
    loading ? [] : filterSuggestions(options, q),
    (o) => {
      set(o.value);
      onChange?.(o.value, o);
      toggle(false);
    },
    selected?.value,
  );
  return (
    <div
      className={ui.stack}
      data-size={size}
      data-invalid={!!error}
      ref={attach}
    >
      {!hideLabel && (
        <label className={s.header} htmlFor={id ?? uid}>
          {label}
        </label>
      )}
      <Popover.Root open={visible} onOpenChange={toggle}>
        <Popover.Trigger asChild>
          <button
            type="button"
            aria-label={label}
            aria-invalid={!!error}
            {...props}
            data-nook-field={name}
            aria-describedby={[
              props["aria-describedby"],
              uid + "-value",
              (error || description) && uid + "-hint",
            ]
              .filter(Boolean)
              .join(" ")}
            id={id ?? uid}
            ref={node}
            data-width={widthMode}
            className={[ui.field, m.trigger, className].join(" ")}
            data-variant={variant}
            onKeyDown={(e) => {
              props.onKeyDown?.(e);
              if (
                !e.defaultPrevented &&
                ["ArrowUp", "ArrowDown"].includes(e.key)
              ) {
                e.preventDefault();
                toggle(true);
              }
            }}
          >
            <SmoothFace />
            <span className={widthMode === "content" ? s.fit : s.flex}>
              <span id={uid + "-value"} ref={measure} className={s.row}>
                <span key={current} className={[s.row, s.swap].join(" ")}>
                  {selected ? (
                    renderValue ? (
                      renderValue(selected)
                    ) : (
                      <>
                        {selected.icon}
                        <span className={s.clip}>{selected.label}</span>
                      </>
                    )
                  ) : (
                    <span className={s.sub}>{placeholder}</span>
                  )}
                </span>
              </span>
            </span>
            <IconMorph name="chevron" active={visible} size={15} />
          </button>
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Content
            data-nook-theme={theme}
            className={[overlay.panel, m.panel].join(" ")}
            aria-label={label}
            align={align}
            sideOffset={4}
            collisionPadding={10}
            style={{
              width:
                panelWidth ??
                (widthMode === "content"
                  ? "max(216px, var(--radix-popover-trigger-width))"
                  : "var(--radix-popover-trigger-width)"),
            }}
            onOpenAutoFocus={(e) => {
              e.preventDefault();
              menu.set(undefined);
              picker.current?.focus({ preventScroll: true });
            }}
          >
            <SmoothFace />
            <div className={m.filter} data-search={search}>
              <HugeiconsIcon icon={Search01Icon} size={15} aria-hidden />
              <input
                ref={picker}
                role="combobox"
                aria-expanded="true"
                aria-label={search ? searchPlaceholder : label}
                autoComplete="off"
                {...menu.attrs}
                className={ui.input}
                readOnly={!search}
                placeholder={searchPlaceholder}
                value={q}
                onChange={(e) => {
                  query(e.target.value);
                  menu.set(undefined);
                }}
                onKeyDown={(e) => {
                  menu.key(e, !search);
                  if (!search && e.key.length === 1) {
                    const next = options.find(
                      (o) =>
                        !o.disabled &&
                        o.label.toLowerCase().startsWith(e.key.toLowerCase()),
                    );
                    if (next) menu.set(next.value);
                  }
                }}
              />
            </div>
            <Suggestions
              menu={menu}
              selected={current ?? undefined}
              label={label}
              empty={empty}
              loading={loading}
              maxHeight={maxListHeight}
            />
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
      {name && (
        <input
          type="hidden"
          form={props.form}
          name={name}
          value={current ?? ""}
          disabled={props.disabled}
        />
      )}
      {(error || description) && (
        <span
          id={uid + "-hint"}
          role={error ? "alert" : undefined}
          className={error ? ui.error : ui.hint}
        >
          {error || description}
        </span>
      )}
    </div>
  );
}
