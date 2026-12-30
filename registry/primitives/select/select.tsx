"use client";
import { IconMorph } from "../../foundation/icon-morph";
import { Feedback, CloseMark } from "../../foundation/feedback";
import {
  SelectionMenu,
  SelectionIndicatorMark,
  selectionPanel,
  selectionList,
  selectionRow,
  type SelectionIndicator,
} from "../../foundation/selection-menu";
import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type Ref,
  type CSSProperties,
} from "react";
import {
  Button,
  ComboBox,
  Group,
  Input,
  Label,
  ListBox,
  ListBoxItem,
  ListBoxSection,
  Header,
  Popover,
  Select as AriaSelect,
  SelectValue,
  Text,
  type Key,
} from "react-aria-components";
import "../../foundation/tokens.css";
import { SmoothFace } from "../../foundation/smooth-face";
import type { ControlSize, FieldVariant } from "../../foundation/field";
import field from "../../foundation/field.module.css";
import s from "./select.module.css";

export type SelectOption = {
  value: string;
  label: string;
  description?: string;
  group?: string;
  icon?: ReactNode;
  disabled?: boolean;
};
type Selection<T> = {
  value?: T;
  defaultValue?: T;
  onChange?: (value: T) => void;
};
export type SelectProps = {
  options: readonly SelectOption[];
  label?: ReactNode;
  "aria-label"?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: boolean;
  description?: ReactNode;
  error?: ReactNode;
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
  searchable?: boolean;
  clearable?: boolean;
  selectionIndicator?: SelectionIndicator;
  loading?: boolean;
  emptyMessage?: string;
  name?: string;
  id?: string;
  size?: ControlSize;
  variant?: FieldVariant;
  className?: string;
  style?: CSSProperties;
  ref?: Ref<HTMLDivElement>;
  onOpenChange?: (open: boolean) => void;
  renderOption?: (option: SelectOption) => ReactNode;
} & (
  | ({ multiple?: false } & Selection<string | null>)
  | ({ multiple: true } & Selection<string[]>)
);

export function Select(props: SelectProps) {
  const {
    options,
    ref,
    style,
    className,
    variant = "outline",
    size = "md",
    placeholder = "Choose an option",
    searchable,
    loading,
    disabled,
    required,
    label,
    description,
    error,
    multiple,
    clearable,
  } = props;
  const [local, setLocal] = useState(
    () => props.defaultValue ?? (multiple ? [] : null),
  );
  const root = useRef<HTMLDivElement>(null);
  const [theme, setTheme] = useState<string>();
  const [query, setQuery] = useState("");
  const current = props.value === undefined ? local : props.value;
  const values = Array.isArray(current)
    ? current
    : current === null
      ? []
      : [current];
  const selected = options.filter((option) => values.includes(option.value));
  const groups = new Map<string, SelectOption[]>();
  for (const option of options) {
    // Keep filtered results flat. Nested collections break filtering in React development builds.
    const key = searchable ? "" : (option.group ?? "");
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(option);
  }
  useEffect(() => {
    const form = root.current?.closest("form");
    const reset = () => {
      setLocal(props.defaultValue ?? (multiple ? [] : null));
      setQuery("");
    };
    form?.addEventListener("reset", reset);
    return () => form?.removeEventListener("reset", reset);
  }, [props.defaultValue, multiple]);
  function change(key: Key | Key[] | null) {
    if (props.multiple) {
      const next = Array.isArray(key) ? key.map(String) : [];
      setLocal(next);
      props.onChange?.(next);
    } else {
      const next = key === null ? null : String(key);
      setLocal(next);
      props.onChange?.(next);
    }
    setQuery("");
  }
  const invalid = !!error || props["aria-invalid"];
  const common = {
    id: props.id,
    "aria-label": props["aria-label"],
    "aria-describedby": props["aria-describedby"],
    name: props.name,
    isDisabled: disabled || loading,
    isInvalid: invalid,
    isRequired: required,
    selectionMode: multiple ? ("multiple" as const) : ("single" as const),
    value: current,
    onChange: change,
    onOpenChange: (open: boolean) => {
      if (open)
        setTheme(
          root.current
            ?.closest("[data-nook-theme]")
            ?.getAttribute("data-nook-theme") ?? undefined,
        );
      else setQuery("");
      props.onOpenChange?.(open);
    },
    className: s.root,
    ref,
  };
  const classes = [field.input, field[variant], field[size], s.trigger].join(
    " ",
  );
  const chevron = (
    <IconMorph
      name="chevron"
      active={false}
      size={16}
      data-disclosure=""
      strokeWidth={1.65}
    />
  );
  const face = <SmoothFace className={field.face} ringClassName={field.ring} />;
  const indicator = props.selectionIndicator ?? "check";
  const item = (o: SelectOption) => (
    <ListBoxItem
      key={o.value}
      id={o.value}
      textValue={o.label}
      isDisabled={o.disabled}
      className={selectionRow}
      data-indicator={indicator}
    >
      {({ isSelected }) => (
        <>
          {isSelected && <SmoothFace radius={8} />}
          {props.renderOption ? (
            props.renderOption(o)
          ) : (
            <>
              {o.icon}
              <span>
                {o.label}
                {(o.description || (searchable && o.group)) && (
                  <small>
                    {[searchable && o.group, o.description]
                      .filter(Boolean)
                      .join(" · ")}
                  </small>
                )}
              </span>
            </>
          )}
          <SelectionIndicatorMark indicator={indicator} />
        </>
      )}
    </ListBoxItem>
  );
  const menu = (
    <Popover
      className={selectionPanel}
      data-nook-theme={theme}
      offset={6}
      placement="bottom start"
    >
      <SelectionMenu>
        <ListBox<SelectOption>
          data-nook-scroll=""
          className={selectionList}
          renderEmptyState={() => (
            <div className={s.empty}>
              {props.emptyMessage ?? "No matching options"}
            </div>
          )}
        >
          {[...groups].flatMap(([group, items]) =>
            group
              ? [
                  <ListBoxSection key={group} id={"group-" + group}>
                    <Header className={s.heading}>{group}</Header>
                    {items.map(item)}
                  </ListBoxSection>,
                ]
              : items.map(item),
          )}
        </ListBox>
      </SelectionMenu>
    </Popover>
  );
  const title = label && <Label className={s.label}>{label}</Label>;
  const hint = (
    <Feedback error={error}>
      {(error || description) && (
        <Text
          slot={error ? "errorMessage" : "description"}
          className={s.hint}
          role={error ? "alert" : undefined}
        >
          {error || description}
        </Text>
      )}
    </Feedback>
  );
  const caption = loading
    ? "Loading…"
    : options.length === 0
      ? (props.emptyMessage ?? "No options")
      : placeholder;
  const clear = clearable && values.length > 0 && !disabled && !loading && (
    <button
      type="button"
      className={s.clear}
      aria-label="Clear selection"
      onClick={() => {
        change(multiple ? [] : null);
        root.current
          ?.querySelector<HTMLElement>(
            '[role="combobox"],button[aria-haspopup]',
          )
          ?.focus();
      }}
    >
      <SmoothFace radius={6} />
      <CloseMark />
    </button>
  );
  return (
    <div
      ref={root}
      style={style}
      className={[s.outer, className].filter(Boolean).join(" ")}
      aria-busy={loading}
    >
      {searchable ? (
        <ComboBox<SelectOption, "single" | "multiple">
          {...common}
          allowsEmptyCollection
          menuTrigger="focus"
          {...(multiple ? { inputValue: query, onInputChange: setQuery } : {})}
        >
          {title}
          <div className={field.frame}>
            <Group className={classes} aria-invalid={invalid}>
              <Input className={s.search} placeholder={caption} />
              <Button className={s.arrow} aria-label="Show options">
                <SmoothFace radius={6} />
                {chevron}
              </Button>
            </Group>
            {face}
            {clear}
          </div>
          {menu}
          {hint}
        </ComboBox>
      ) : (
        <AriaSelect<SelectOption, "single" | "multiple">
          {...common}
          placeholder={caption}
        >
          {title}
          <div className={field.frame}>
            <Button className={classes} aria-invalid={invalid}>
              <SelectValue className={s.value}>
                {({ isPlaceholder, selectedText }) => (
                  <span key={selectedText} className={s.changed}>
                    {isPlaceholder ? caption : selectedText}
                  </span>
                )}
              </SelectValue>
              {chevron}
            </Button>
            {face}
            {clear}
          </div>
          {menu}
          {hint}
        </AriaSelect>
      )}
      {multiple && searchable && selected.length > 0 && (
        <div className={s.chips}>
          {selected.map((o) => (
            <button
              type="button"
              key={o.value}
              disabled={disabled || loading || o.disabled}
              aria-label={"Remove " + o.label}
              onClick={(event) => {
                const button = event.currentTarget;
                const enabled = Array.from(
                  button.parentElement!.querySelectorAll<HTMLButtonElement>(
                    "button:enabled",
                  ),
                );
                const index = enabled.indexOf(button);
                const next =
                  enabled[index + 1] ??
                  enabled[index - 1] ??
                  root.current?.querySelector<HTMLInputElement>(
                    '[role="combobox"]',
                  );
                change(values.filter((v) => v !== o.value));
                next?.focus();
              }}
            >
              <SmoothFace radius={7} />
              {o.label} <CloseMark size={13} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
