"use client";
import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  useImperativeHandle,
  type ComponentPropsWithRef,
  type ReactNode,
} from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  CheckmarkCircle02Icon,
  AlertCircleIcon,
} from "@hugeicons/core-free-icons";
import "../../foundation/tokens.css";
import { SmoothFace } from "../../foundation/smooth-face";
import { Feedback } from "../../foundation/feedback";
import type { ControlSize } from "../../foundation/field";
import ui from "../../foundation/surface.module.css";
import s from "./form.module.css";

export type FormErrors = Record<string, string>;
export type FormState = {
  status: "idle" | "pending" | "success" | "error";
  errors: FormErrors;
};
export type FormProps = Omit<ComponentPropsWithRef<"form">, "children"> & {
  children: ReactNode | ((state: FormState) => ReactNode);
  size?: ControlSize;
  variant?: "plain" | "outline" | "soft";
  validate?: (data: FormData) => FormErrors | undefined;
  onSave?: (
    data: FormData,
    signal: AbortSignal,
  ) => void | FormErrors | Promise<void | FormErrors>;
  onFailure?: (cause: unknown) => void;
  failureMessage?: ReactNode;
  successMessage?: ReactNode;
  focusInvalid?: boolean;
};
function fieldName(field: HTMLElement) {
  return field.getAttribute("name") ?? field.dataset.nookField ?? "";
}
const idle: FormState = { status: "idle", errors: {} };
export function Form({
  ref,
  size = "md",
  variant = "plain",
  children,
  className,
  onSave,
  onFailure,
  validate,
  focusInvalid = true,
  onSubmit,
  onReset,
  onInput,
  successMessage = "Changes saved",
  failureMessage = "Could not save. Try again.",
  noValidate = false,
  ...props
}: FormProps) {
  const node = useRef<HTMLFormElement>(null);
  useImperativeHandle(ref, () => node.current!, []);
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);
  const [state, set] = useState(idle);
  function cancel() {
    request.current?.abort();
    request.current = null;
  }
  function edit(field: EventTarget | null) {
    if (state.status === "idle") return;
    // An edit invalidates the response to the submitted snapshot.
    cancel();
    const errors = { ...state.errors };
    if (field instanceof HTMLElement) delete errors[fieldName(field)];
    set(Object.keys(errors).length ? { status: "error", errors } : idle);
  }
  const externalInput = useEffectEvent((event: Event) => {
    const field = event.target;
    const form = node.current;
    if (
      form &&
      field instanceof HTMLElement &&
      !form.contains(field) &&
      "form" in field &&
      field.form === form
    )
      edit(field);
  });
  useEffect(() => {
    // Events from associated controls outside the form skip its DOM subtree.
    const doc = node.current?.ownerDocument;
    if (!props.id || !doc) return;
    doc.addEventListener("input", externalInput);
    return () => doc.removeEventListener("input", externalInput);
  }, [props.id]);
  function reject(form: HTMLFormElement, errors: FormErrors) {
    set({ status: "error", errors });
    if (!focusInvalid) return;
    const target = Array.from(form.elements).find(
      (field) =>
        field instanceof HTMLElement &&
        field.matches(
          "input:not([type=hidden]):enabled,select:enabled,textarea:enabled,button:enabled",
        ) &&
        Object.hasOwn(errors, fieldName(field)),
    );
    if (target instanceof HTMLElement) target.focus();
  }
  const message =
    state.status === "success"
      ? successMessage
      : state.status === "error"
        ? Object.keys(state.errors).length && typeof children === "function"
          ? null
          : Object.values(state.errors)[0] || failureMessage
        : null;
  return (
    <form
      {...props}
      className={[ui.stack, s.form, className].filter(Boolean).join(" ")}
      data-size={size}
      data-variant={variant}
      ref={node}
      aria-busy={state.status === "pending" || props["aria-busy"]}
      noValidate={noValidate}
      onReset={(event) => {
        onReset?.(event);
        if (!event.defaultPrevented) {
          cancel();
          set(idle);
        }
      }}
      onInput={(event) => {
        onInput?.(event);
        edit(event.target);
      }}
      onSubmit={async (event) => {
        if (request.current) {
          event.preventDefault();
          return;
        }
        onSubmit?.(event);
        if (event.defaultPrevented || (!onSave && !validate)) return;
        const form = event.currentTarget;
        const data = new FormData(
          form,
          (event.nativeEvent as SubmitEvent).submitter,
        );
        const issues = validate?.(data);
        if (issues && Object.keys(issues).length) {
          event.preventDefault();
          reject(form, issues);
          return;
        }
        if (!onSave) return;
        event.preventDefault();
        const controller = new AbortController();
        request.current = controller;
        set({ status: "pending", errors: {} });
        try {
          const errors = await onSave(data, controller.signal);
          if (controller.signal.aborted) return;
          if (errors && Object.keys(errors).length) reject(form, errors);
          else set({ status: "success", errors: {} });
        } catch (cause) {
          if (!controller.signal.aborted) {
            reject(form, {});
            onFailure?.(cause);
          }
        } finally {
          if (request.current === controller) request.current = null;
        }
      }}
    >
      {variant !== "plain" && <SmoothFace />}
      {typeof children === "function" ? children(state) : children}
      <Feedback error={state.status === "error" && message} gap={14}>
        {message && (
          <span
            className={s.message}
            role={state.status === "success" ? "status" : "alert"}
          >
            <HugeiconsIcon
              icon={
                state.status === "success"
                  ? CheckmarkCircle02Icon
                  : AlertCircleIcon
              }
              size={16}
              aria-hidden
            />
            {message}
          </span>
        )}
      </Feedback>
    </form>
  );
}
