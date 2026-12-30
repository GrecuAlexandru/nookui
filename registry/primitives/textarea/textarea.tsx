"use client";
import {
  useId,
  useState,
  useRef,
  useEffect,
  useImperativeHandle,
  type ComponentPropsWithRef,
} from "react";
import "../../foundation/tokens.css";
import { SmoothFace } from "../../foundation/smooth-face";
import surface from "../../foundation/surface.module.css";
import type { ControlSize, FieldVariant } from "../../foundation/field";
import field from "../../foundation/field.module.css";
import s from "./textarea.module.css";
export type TextareaProps = ComponentPropsWithRef<"textarea"> & {
  /** In a compound field the parent supplies the face, sizing and focus border. */
  variant?: FieldVariant | "inset";
  size?: ControlSize;
  autoGrow?: boolean;
  maxRows?: number;
  resize?: "vertical" | "none";
  showCount?: boolean;
};
export function Textarea({
  variant = "outline",
  size = "md",
  rows = 3,
  maxRows,
  resize = "vertical",
  autoGrow = false,
  showCount = false,
  ref,
  className,
  onChange,
  style,
  "aria-describedby": describedBy,
  ...props
}: TextareaProps) {
  const id = useId();
  const node = useRef<HTMLTextAreaElement>(null);
  useImperativeHandle(ref, () => node.current!, []);
  const [length, setLength] = useState(String(props.defaultValue ?? "").length);
  useEffect(() => {
    const control = node.current;
    const form = control?.form;
    if (!control || !form || !showCount) return;
    const reset = () => queueMicrotask(() => setLength(control.value.length));
    form.addEventListener("reset", reset);
    return () => form.removeEventListener("reset", reset);
  }, [showCount, props.form]);
  const count = props.value === undefined ? length : String(props.value).length;
  const inset = variant === "inset";
  const editor = (
    <textarea
      data-nook-scroll=""
      {...props}
      ref={node}
      rows={rows}
      aria-describedby={
        [describedBy, showCount ? id : null].filter(Boolean).join(" ") ||
        undefined
      }
      className={[
        inset ? surface.input : field.input,
        !inset && field[variant],
        !inset && field[size],
        !inset && s.area,
        autoGrow && s.grow,
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      style={{
        resize: autoGrow ? "none" : resize,
        minHeight: autoGrow ? "calc(" + rows + "lh + 22px)" : undefined,
        maxHeight: maxRows
          ? "calc(" + Math.max(rows, maxRows) + "lh + 22px)"
          : undefined,
        ...style,
      }}
      onChange={(event) => {
        if (showCount) setLength(event.currentTarget.value.length);
        onChange?.(event);
      }}
    />
  );
  if (inset && !showCount) return editor;
  return (
    <span className={s.root}>
      {inset ? (
        editor
      ) : (
        <span className={field.frame}>
          {editor}
          <SmoothFace className={field.face} ringClassName={field.ring} />
        </span>
      )}
      {showCount && (
        <span id={id} className={s.count}>
          {count}
          {props.maxLength != null ? " / " + props.maxLength : null}
        </span>
      )}
    </span>
  );
}
