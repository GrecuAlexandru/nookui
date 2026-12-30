"use client";
import {
  cloneElement,
  createContext,
  useContext,
  useId,
  useRef,
  useLayoutEffect,
  useState,
  type ReactElement,
  type ReactNode,
  type ComponentPropsWithRef,
} from "react";
import { Feedback } from "../../foundation/feedback";
import { RollingValue } from "../../foundation/rolling-value";
import type { ControlSize } from "../../foundation/field";
import ui from "../../foundation/surface.module.css";
import s from "../../foundation/editing.module.css";
import "../../foundation/tokens.css";
export type FieldControl = {
  id: string;
  disabled?: boolean;
  required?: boolean;
  "aria-invalid"?: boolean;
  "aria-required"?: boolean;
  "aria-describedby"?: string;
};
// A render child may have its own help text and native validation state.
export function fieldProps(
  control: FieldControl,
  props: Pick<
    ComponentPropsWithRef<"input">,
    "aria-invalid" | "aria-required" | "aria-describedby" | "disabled"
  >,
) {
  return {
    ...control,
    disabled: props.disabled ?? control.disabled,
    "aria-required": control["aria-required"] ?? props["aria-required"],
    "aria-invalid": control["aria-invalid"] ?? props["aria-invalid"],
    "aria-describedby":
      [props["aria-describedby"], control["aria-describedby"]]
        .filter(Boolean)
        .join(" ") || undefined,
  };
}
export type FormFieldProps = Omit<ComponentPropsWithRef<"div">, "children"> & {
  label: ReactNode;
  children: ReactElement<FieldControl> | ((control: FieldControl) => ReactNode);
  description?: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  success?: ReactNode;
  optional?: boolean;
  required?: boolean;
  hideLabel?: boolean;
  disabled?: boolean;
  count?: number;
  maxLength?: number;
  size?: ControlSize;
  action?: ReactNode;
};
const Field = createContext<FieldControl | undefined>(undefined);
export function useFormField() {
  return useContext(Field);
}
export function FormField({
  id,
  label,
  children,
  description,
  hint,
  error,
  success,
  required,
  optional,
  disabled,
  count: suppliedCount,
  maxLength,
  size = "md",
  hideLabel,
  action,
  className,
  ...props
}: FormFieldProps) {
  const uid = useId(),
    element = typeof children === "function" ? null : children.props,
    controlId = id ?? element?.id ?? uid;
  const caption = useRef<HTMLLabelElement>(null);
  const [length, updateLength] = useState(0);
  const automatic = maxLength != null && suppliedCount == null;
  // Read the label's own control, not a nested search or currency input.
  // A render child may also replace a controlled value without an input event.
  useLayoutEffect(() => {
    if (!automatic) return;
    const field = caption.current?.control;
    if (!(
      field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement
    ))
      return;
    const sync = () => updateLength(field.value.length);
    const reset = () => queueMicrotask(sync);
    const form = field.form;
    sync();
    field.addEventListener("input", sync);
    form?.addEventListener("reset", reset);
    return () => {
      field.removeEventListener("input", sync);
      form?.removeEventListener("reset", reset);
    };
  }, [automatic, children, controlId]);
  const count = suppliedCount ?? (automatic ? length : undefined);
  const over = count != null && maxLength != null && count > maxLength,
    issue = error || (over ? "Character limit exceeded." : null);
  const note = issue || success || description || hint;
  const control: FieldControl = {
    id: controlId,
    disabled: disabled ?? element?.disabled,
    required: required ?? element?.required,
    "aria-required":
      required ?? element?.required ?? element?.["aria-required"],
    "aria-invalid": issue ? true : element?.["aria-invalid"],
    "aria-describedby":
      [
        element?.["aria-describedby"],
        note && uid + "-hint",
        count != null && uid + "-count",
      ]
        .filter(Boolean)
        .join(" ") || undefined,
  };
  return (
    <div
      {...props}
      className={[ui.stack, className].filter(Boolean).join(" ")}
      data-invalid={!!issue}
      data-size={size}
    >
      <div className={hideLabel ? s.hidden : s.header}>
        <label ref={caption} htmlFor={controlId}>
          {label}
          {control.required ? (
            <span aria-hidden className={s.danger}>
              {" "}
              *
            </span>
          ) : optional ? (
            <span className={s.sub}> (optional)</span>
          ) : null}
        </label>
        {count != null && (
          <span
            className={[s.count, over ? s.danger : ""].join(" ")}
            id={uid + "-count"}
          >
            <RollingValue value={count} text={String(count)} />
            {maxLength != null && " / " + maxLength}
          </span>
        )}
        {action}
      </div>
      <Field.Provider value={control}>
        {typeof children === "function"
          ? children(control)
          : cloneElement(children, control)}
      </Field.Provider>
      <Feedback error={issue}>
        {note ? (
          <span
            id={uid + "-hint"}
            className={[
              ui.hint,
              issue ? s.danger : success ? s.good : "",
              s.swap,
            ].join(" ")}
            role={issue ? "alert" : success ? "status" : undefined}
          >
            {note}
          </span>
        ) : null}
      </Feedback>
    </div>
  );
}
