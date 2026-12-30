"use client";
import { useFitWidth, type WidthMode } from "../../foundation/fit-width";
import { useControl } from "../../foundation/use-control";
import { SmoothFace } from "../../foundation/smooth-face";
import s from "../../foundation/editing.module.css";
import type { ControlSize } from "../../foundation/field";
import "../../foundation/tokens.css";
import { FormField } from "../../primitives/form-field/form-field";
import { Button } from "../../primitives/button/button";
import {
  useState,
  useRef,
  useLayoutEffect,
  type ComponentPropsWithRef,
} from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  PencilEdit02Icon,
  Tick02Icon,
  Cancel01Icon,
} from "@hugeicons/core-free-icons";
import { useTask } from "../../foundation/use-task";
import local from "./inline-edit.module.css";
export type InlineEditProps = Omit<
  ComponentPropsWithRef<"div">,
  "children" | "defaultValue" | "onChange"
> & {
  widthMode?: WidthMode;
  label: string;
  value?: string;
  defaultValue?: string;
  onChange?: (v: string) => void;
  onSave?: (v: string) => unknown;
  validate?: (v: string) => string | null | undefined;
  onCancel?: () => void;
  multiline?: boolean;
  variant?: "title" | "body";
  placeholder?: string;
  saveOnBlur?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  size?: ControlSize;
  maxLength?: number;
  required?: boolean;
  showActions?: boolean;
  trim?: boolean;
  errorMessage?: string;
  defaultEditing?: boolean;
};
export function InlineEdit({
  widthMode = "content",
  label,
  value,
  defaultValue = "",
  onChange,
  onSave,
  validate,
  onCancel,
  multiline,
  variant = "body",
  placeholder = "Add text",
  saveOnBlur,
  disabled,
  readOnly,
  size = "md",
  maxLength,
  required,
  showActions = true,
  trim = true,
  errorMessage = "Could not save. Try again.",
  defaultEditing = false,
  className,
  ref,
  ...props
}: InlineEditProps) {
  const sizing = multiline ? "fill" : widthMode;
  const measure = useFitWidth(sizing);
  const [current, set, node] = useControl<string, HTMLDivElement>(
    value,
    defaultValue,
    ref,
  );
  const [editing, edit] = useState(defaultEditing),
    [draft, change] = useState(current),
    [error, fail] = useState("");
  const task = useTask(1400),
    busy = task.phase === "pending",
    returnFocus = useRef(false),
    active = editing && !disabled && !readOnly;
  useLayoutEffect(() => {
    if (active) {
      const editor = node.current?.querySelector<
        HTMLInputElement | HTMLTextAreaElement
      >("input,textarea");
      editor?.focus({ preventScroll: true });
      editor?.setSelectionRange(editor.value.length, editor.value.length);
    } else if (returnFocus.current) {
      node.current?.querySelector("button")?.focus();
      returnFocus.current = false;
    }
  }, [active, node]);
  function cancel() {
    if (busy) return;
    returnFocus.current = true;
    fail("");
    edit(false);
    onCancel?.();
  }
  function save(restore = true) {
    if (busy || !active) return;
    const next = trim ? draft.trim() : draft,
      problem = required && !next ? "Enter a value." : validate?.(next);
    if (problem) {
      fail(problem);
      node.current?.querySelector<HTMLElement>("input,textarea")?.focus();
      return;
    }
    returnFocus.current = restore;
    if (current === next) {
      edit(false);
      return;
    }
    void task.run(
      () => onSave?.(next),
      () => {
        set(next);
        onChange?.(next);
        edit(false);
      },
      () => {
        fail(errorMessage);
        node.current?.querySelector<HTMLElement>("input,textarea")?.focus();
      },
    );
  }
  const Tag = multiline ? "textarea" : "input";
  return (
    <div
      {...props}
      ref={node}
      className={[local.root, className].join(" ")}
      data-variant={variant}
      data-size={size}
      onBlur={(e) => {
        props.onBlur?.(e);
        if (saveOnBlur && active && !e.currentTarget.contains(e.relatedTarget))
          save(false);
      }}
    >
      {active ? (
        <FormField label={label} hideLabel error={error} size={size}>
          {({ id, "aria-describedby": hint }) => (
            <div className={local.edit}>
              <div className={local.frame} data-width={sizing}>
                <SmoothFace />
                <span
                  ref={measure}
                  aria-hidden
                  className={[s.probe, local.text].join(" ")}
                  data-value={draft || placeholder}
                />
                <Tag
                  id={id}
                  aria-describedby={hint}
                  aria-invalid={!!error}
                  className={local.text}
                  placeholder={placeholder}
                  value={draft}
                  required={required}
                  maxLength={maxLength}
                  readOnly={busy}
                  onChange={(e) => {
                    change(e.target.value);
                    fail("");
                  }}
                  onKeyDown={(e) => {
                    if (e.nativeEvent.isComposing) return;
                    if (e.key === "Escape") {
                      e.preventDefault();
                      e.stopPropagation();
                      cancel();
                    }
                    if (
                      e.key === "Enter" &&
                      (!multiline || e.metaKey || e.ctrlKey)
                    ) {
                      e.preventDefault();
                      save();
                    }
                  }}
                />
              </div>{" "}
              {showActions && (
                <div className={local.tools}>
                  <Button
                    aria-label="Save"
                    size="sm"
                    loading={busy}
                    iconOnly
                    onClick={() => save()}
                  >
                    <HugeiconsIcon icon={Tick02Icon} />
                  </Button>
                  <Button
                    aria-label="Cancel"
                    size="sm"
                    variant="ghost"
                    iconOnly
                    disabled={busy}
                    onClick={cancel}
                  >
                    <HugeiconsIcon icon={Cancel01Icon} />
                  </Button>
                </div>
              )}
            </div>
          )}
        </FormField>
      ) : readOnly ? (
        <span className={local.text}>{current || placeholder}</span>
      ) : (
        <Button
          disabled={disabled}
          aria-label={"Edit " + label}
          aria-description={current || placeholder}
          size={size}
          data-width={sizing}
          className={local.view}
          variant="ghost"
          onClick={() => {
            change(current);
            fail("");
            edit(true);
          }}
        >
          <span className={local.text} data-empty={!current}>
            {current || placeholder}
          </span>
          {task.phase === "success" ? (
            <span
              role="status"
              aria-label="Saved"
              className={[s.good, local.saved].join(" ")}
            >
              <HugeiconsIcon icon={Tick02Icon} size={16} />
            </span>
          ) : (
            <HugeiconsIcon icon={PencilEdit02Icon} />
          )}
        </Button>
      )}
    </div>
  );
}
