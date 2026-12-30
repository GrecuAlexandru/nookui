"use client";
import { useId } from "react";
import type { ReactNode, CSSProperties } from "react";
import { Button, type ButtonProps } from "../../primitives/button/button";
import { HugeiconsIcon } from "@hugeicons/react";
import { Tick02Icon } from "@hugeicons/core-free-icons";
import { useHold } from "../../foundation/use-hold";
import { useTask } from "../../foundation/use-task";
import { ActionLabel, HoldFill } from "../../foundation/action-label";
import s from "../../foundation/action.module.css";
export type HoldToConfirmProps = Omit<
  ButtonProps,
  "children" | "onClick" | "type" | "iconOnly"
> & {
  label: string;
  icon?: ReactNode;
  holdingLabel?: string;
  confirmedLabel?: string;
  errorLabel?: string;
  duration?: number;
  confirmed?: boolean;
  resetAfter?: number;
  onHoldChange?: (holding: boolean) => void;
  onConfirm: () => unknown;
  onActionError?: (error: unknown) => void;
};
export function HoldToConfirm({
  label,
  icon,
  holdingLabel = "Keep holding",
  confirmedLabel = "Confirmed",
  errorLabel = "Hold to retry",
  duration = 1100,
  confirmed,
  onConfirm,
  onHoldChange,
  onActionError,
  resetAfter,
  disabled,
  loading,
  style,
  className,
  ...props
}: HoldToConfirmProps) {
  const hint = useId();
  const { phase, run } = useTask(resetAfter);
  const done = confirmed ?? phase === "success",
    busy = loading || phase === "pending";
  const { events, holding, ms } = useHold(
    duration,
    !!(
      done ||
      busy ||
      disabled ||
      props["aria-disabled"] === true ||
      props["aria-disabled"] === "true"
    ),
    () => void run(onConfirm, undefined, onActionError),
    onHoldChange,
  );
  const text = done
    ? confirmedLabel
    : holding
      ? holdingLabel
      : phase === "error"
        ? errorLabel
        : label;
  return (
    <Button
      {...props}
      onPointerDown={(e) => {
        props.onPointerDown?.(e);
        if (!e.defaultPrevented) events.onPointerDown(e);
      }}
      onPointerMove={(e) => {
        props.onPointerMove?.(e);
        events.onPointerMove(e);
      }}
      onPointerUp={(e) => {
        events.onPointerUp();
        props.onPointerUp?.(e);
      }}
      onPointerCancel={(e) => {
        events.onPointerCancel();
        props.onPointerCancel?.(e);
      }}
      onLostPointerCapture={(e) => {
        events.onLostPointerCapture();
        props.onLostPointerCapture?.(e);
      }}
      onBlur={(e) => {
        events.onBlur();
        props.onBlur?.(e);
      }}
      onKeyDown={(e) => {
        props.onKeyDown?.(e);
        if (!e.defaultPrevented || e.key === "Escape") events.onKeyDown(e);
      }}
      onKeyUp={(e) => {
        events.onKeyUp(e);
        props.onKeyUp?.(e);
      }}
      type="button"
      aria-label={props["aria-label"] ?? text}
      aria-describedby={
        [props["aria-describedby"], done ? null : hint]
          .filter(Boolean)
          .join(" ") || undefined
      }
      className={[s.hold, className].join(" ")}
      data-holding={holding}
      data-confirmed={done}
      variant={phase === "error" ? "destructiveSoft" : props.variant}
      style={{ ...style, "--hold-duration": ms + "ms" } as CSSProperties}
      disabled={disabled}
      loading={busy}
      aria-disabled={done || props["aria-disabled"]}
      onContextMenu={(e) => {
        props.onContextMenu?.(e);
        if (holding) e.preventDefault();
      }}
    >
      <HoldFill />
      <ActionLabel phase={text} success={done}>
        {done ? <HugeiconsIcon aria-hidden icon={Tick02Icon} /> : icon}
        {text}
      </ActionLabel>
      <span className={s.sr} id={hint}>
        Hold the button, Space or Enter for {ms / 1000} seconds. Release early
        to cancel.
      </span>
      <span className={s.sr} role="status">
        {done || phase === "error" ? text : ""}
      </span>
    </Button>
  );
}
