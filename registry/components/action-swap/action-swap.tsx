"use client";
import { useEffect, type ReactNode } from "react";
import {
  Button,
  type ButtonProps,
  type ButtonVariant,
} from "../../primitives/button/button";
import { Spinner } from "../../primitives/spinner/spinner";
import { useTask } from "../../foundation/use-task";
import { useControl } from "../../foundation/use-control";
import { ActionLabel } from "../../foundation/action-label";
import s from "../../foundation/action.module.css";
export type SwapState = {
  value: string;
  label: string;
  icon?: ReactNode;
  variant?: ButtonVariant;
  pendingLabel?: string;
  returnAfter?: number;
};
export type ActionSwapProps = Omit<
  ButtonProps,
  "value" | "defaultValue" | "onChange" | "children"
> & {
  states: readonly SwapState[];
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  onAction?: (next: SwapState, current: SwapState) => unknown;
  onActionError?: (error: unknown) => void;
  errorLabel?: string;
};
export function ActionSwap({
  states,
  value,
  defaultValue,
  onChange,
  onAction,
  onActionError,
  errorLabel = "Try again",
  ref,
  iconOnly,
  variant,
  onClick,
  ...props
}: ActionSwapProps) {
  const [active, set, node] = useControl<string, HTMLButtonElement>(
    value,
    defaultValue ?? states[0]?.value ?? "",
    ref,
  );
  const index = Math.max(
      0,
      states.findIndex((x) => x.value === active),
    ),
    current = states[index],
    next = states[(index + 1) % states.length],
    first = states[0]?.value;
  const { phase, run } = useTask(0);
  const duration = current?.returnAfter;
  useEffect(() => {
    if (!duration || !first || active === first || phase === "pending") return;
    const id = setTimeout(() => {
      set(first);
      onChange?.(first);
    }, duration);
    return () => clearTimeout(id);
  }, [duration, first, active, set, onChange, phase]);
  if (!next || !current) return null;
  const pending = phase === "pending",
    error = phase === "error",
    text = pending
      ? (next.pendingLabel ?? "Working")
      : error
        ? errorLabel
        : current.label;
  return (
    <Button
      aria-label={text}
      {...props}
      className={[s.task, props.className].filter(Boolean).join(" ")}
      ref={node}
      variant={error ? "destructiveSoft" : (current.variant ?? variant)}
      iconOnly={iconOnly}
      aria-busy={pending || props.loading}
      aria-disabled={pending || props["aria-disabled"]}
      onClick={(e) => {
        onClick?.(e);
        if (!e.defaultPrevented)
          void run(
            () => onAction?.(next, current),
            () => {
              set(next.value);
              onChange?.(next.value);
            },
            onActionError,
          );
      }}
    >
      <ActionLabel phase={phase + text}>
        {pending ? <Spinner size={14} aria-hidden /> : current.icon}
        {!iconOnly && text}
      </ActionLabel>
      <span className={s.sr} role="status">
        {text}
      </span>
    </Button>
  );
}
