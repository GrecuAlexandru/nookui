"use client";
import { Button, type ButtonProps } from "../../primitives/button/button";
import { Spinner } from "../../primitives/spinner/spinner";
import { HugeiconsIcon } from "@hugeicons/react";
import { Tick02Icon, RefreshIcon } from "@hugeicons/core-free-icons";
import { useTask } from "../../foundation/use-task";
import { ActionLabel } from "../../foundation/action-label";
import s from "../../foundation/action.module.css";
import local from "./action-button.module.css";
import type { ReactNode } from "react";
export type ActionButtonProps = Omit<ButtonProps, "children"> & {
  label: string;
  icon?: ReactNode;
  pendingLabel?: string;
  successLabel?: string;
  errorLabel?: string;
  resetAfter?: number;
  onAction: () => unknown;
  onActionError?: (error: unknown) => void;
};
export function ActionButton({
  label,
  icon,
  pendingLabel = "Saving",
  successLabel = "Saved",
  errorLabel = "Retry",
  resetAfter,
  onAction,
  onActionError,
  onClick,
  loading,
  iconOnly,
  variant = "primary",
  ...props
}: ActionButtonProps) {
  const task = useTask(resetAfter),
    phase = loading ? "pending" : task.phase;
  const text = {
    idle: label,
    pending: pendingLabel,
    success: successLabel,
    error: errorLabel,
  }[phase];
  return (
    <Button
      aria-label={text}
      {...props}
      className={[
        s.task,
        variant === "primary" && phase !== "error" && local.primary,
        props.className,
      ]
        .filter(Boolean)
        .join(" ")}
      iconOnly={iconOnly}
      variant={phase === "error" ? "destructiveSoft" : variant}
      aria-busy={phase === "pending"}
      aria-disabled={phase === "pending" || props["aria-disabled"]}
      onClick={(e) => {
        onClick?.(e);
        if (!e.defaultPrevented)
          void task.run(onAction, undefined, onActionError);
      }}
    >
      <ActionLabel phase={phase} success={phase === "success"}>
        {phase === "idle" ? (
          icon
        ) : phase === "pending" ? (
          <Spinner size={15} aria-hidden />
        ) : (
          <HugeiconsIcon
            aria-hidden
            icon={phase === "error" ? RefreshIcon : Tick02Icon}
          />
        )}
        {!iconOnly && text}
      </ActionLabel>
      <span role="status" className={s.sr}>
        {phase !== "idle" && text}
      </span>
    </Button>
  );
}
