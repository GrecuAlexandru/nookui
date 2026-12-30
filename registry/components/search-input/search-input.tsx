"use client";
import { ShortcutHint } from "../../foundation/keycap";
import { Feedback, CloseMark, SearchFrame } from "../../foundation/feedback";
import "../../foundation/tokens.css";
import s from "./search-input.module.css";
import { Button } from "../../primitives/button/button";
import { useControl } from "../../foundation/use-control";
import { type ControlSize } from "../../foundation/field";
import ui from "../../foundation/surface.module.css";
import { useId, type ReactNode } from "react";
import { Spinner } from "../../primitives/spinner/spinner";
import { Input, type InputProps } from "../../primitives/input/input";
export type SearchInputProps = Omit<
  InputProps,
  "type" | "value" | "defaultValue" | "onChange" | "size"
> & {
  label: string;
  hideLabel?: boolean;
  size?: ControlSize;
  error?: ReactNode;
  description?: ReactNode;
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  loading?: boolean;
  clearable?: boolean;
  shortcut?: string;
  onSearch?: (query: string) => void;
};
export function SearchInput({
  label,
  hideLabel,
  size = "md",
  error,
  description,
  value,
  defaultValue = "",
  onChange,
  ref,
  id,
  disabled,
  readOnly,
  loading,
  clearable = true,
  shortcut,
  onSearch,
  onKeyDown,
  ...props
}: SearchInputProps) {
  const uid = useId(),
    target = id ?? uid + "-field";
  const [text, set, node] = useControl(value, defaultValue, ref, {
    form: props.form,
  });
  function edit(v: string) {
    set(v);
    onChange?.(v);
  }

  return (
    <div className={ui.stack} data-size={size}>
      {!hideLabel && <label htmlFor={target}>{label}</label>}
      <SearchFrame filled={!!text}>
        <Input
          aria-label={hideLabel ? label : undefined}
          type="search"
          aria-busy={loading}
          onKeyDown={(e) => {
            onKeyDown?.(e);
            if (e.defaultPrevented || e.nativeEvent.isComposing) return;
            if (e.key === "Escape" && text && !readOnly) {
              // Native search inputs also clear on Escape, even when the
              // Clear action is unavailable.
              e.preventDefault();
              if (clearable && !loading) edit("");
            }
            if (e.key === "Enter") {
              if (loading || e.repeat) e.preventDefault();
              else onSearch?.(text);
            }
          }}
          {...props}
          aria-invalid={error ? true : (props["aria-invalid"] ?? false)}
          aria-describedby={
            [props["aria-describedby"], (error || description) && uid]
              .filter(Boolean)
              .join(" ") || undefined
          }
          className={[s.search, props.className].filter(Boolean).join(" ")}
          ref={node}
          id={target}
          size={size}
          style={{
            paddingInlineEnd: !text && shortcut ? 60 : 42,
            ...props.style,
          }}
          disabled={disabled}
          readOnly={readOnly}
          value={text}
          onChange={(e) => edit(e.target.value)}
        />
        <div className={s.end}>
          {loading ? (
            <Spinner size="sm" label="Searching" className={s.spin} />
          ) : clearable && !readOnly ? (
            <Button
              className={s.clear}
              size="sm"
              variant="ghost"
              iconOnly
              aria-label="Clear search"
              disabled={disabled || !text}
              inert={!text}
              aria-hidden={!text}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                edit("");
                node.current?.focus();
              }}
            >
              <CloseMark size={17} />
            </Button>
          ) : null}
          {!loading && !text && shortcut ? (
            <ShortcutHint>{shortcut}</ShortcutHint>
          ) : null}
        </div>
      </SearchFrame>
      <Feedback error={error}>
        {(error || description) && (
          <span
            id={uid}
            role={error ? "alert" : undefined}
            className={error ? ui.error : ui.hint}
          >
            {error || description}
          </span>
        )}
      </Feedback>
    </div>
  );
}
