"use client";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useLayoutEffect,
  type ComponentPropsWithRef,
  type ReactNode,
  type CSSProperties,
  useImperativeHandle,
} from "react";
import { motion } from "motion/react";
import { transitionFor, useReducedMotion } from "../../foundation/motion";
import { SmoothFace } from "../../foundation/smooth-face";
import { Button } from "../../primitives/button/button";
import { Spinner } from "../../primitives/spinner/spinner";
import { HugeiconsIcon } from "@hugeicons/react";
import { Tick02Icon } from "@hugeicons/core-free-icons";
import { ActionLabel, HoldFill } from "../../foundation/action-label";
import { useHold } from "../../foundation/use-hold";
import { useTask, type TaskPhase } from "../../foundation/use-task";
import type { ControlSize } from "../../foundation/field";
import a from "../../foundation/action.module.css";
import s from "./confirm-morph.module.css";
export type ConfirmState = TaskPhase | "confirming";
export type ConfirmMorphProps = Omit<
  ComponentPropsWithRef<"div">,
  "children"
> & {
  label: string;
  icon?: ReactNode;
  prompt?: ReactNode;
  size?: ControlSize;
  tone?: "neutral" | "danger";
  mode?: "press" | "hold" | "countdown";
  holdDuration?: number;
  holdLabel?: string;
  holdingLabel?: string;
  countdown?: number;
  confirmTimeout?: number;
  resultTimeout?: number;
  cancelOnOutsidePress?: boolean;
  disabled?: boolean;
  state?: ConfirmState;
  defaultState?: ConfirmState;
  onStateChange?: (state: ConfirmState) => void;
  onConfirm: () => unknown;
  onUndo?: () => unknown;
  onCancel?: () => void;
  onActionError?: (error: unknown) => void;
  confirmLabel?: string;
  cancelLabel?: string;
  pendingLabel?: string;
  doneLabel?: string;
  retryLabel?: string;
  undoLabel?: string;
  errorLabel?: string;
};
export function ConfirmMorph({
  label,
  icon,
  prompt,
  size,
  tone = "neutral",
  mode = "press",
  holdDuration = 1100,
  holdLabel = "Hold to confirm",
  holdingLabel = "Keep holding",
  countdown = 3,
  confirmTimeout = 0,
  resultTimeout = 3200,
  cancelOnOutsidePress = true,
  disabled,
  state,
  defaultState = "idle",
  onStateChange,
  onConfirm,
  onUndo,
  onActionError,
  onCancel,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  pendingLabel = "Working",
  doneLabel = "Done",
  retryLabel = "Retry",
  undoLabel = "Undo",
  errorLabel = "Failed",
  ref,
  className,
  onKeyDown,
  ...props
}: ConfirmMorphProps) {
  const [local, set] = useState(defaultState),
    phase = state ?? local;
  const [undoing, undo] = useState(false),
    [left, tick] = useState(countdown);
  const root = useRef<HTMLDivElement>(null),
    moveFocus = useRef(false),
    reduced = useReducedMotion();
  useImperativeHandle(ref, () => root.current!, []);
  const { run } = useTask(0);
  const change = useCallback(
    (to: ConfirmState) => {
      moveFocus.current = !!root.current?.contains(document.activeElement);
      set(to);
      onStateChange?.(to);
    },
    [onStateChange],
  );
  const cancel = useCallback(() => {
    change("idle");
    onCancel?.();
  }, [change, onCancel]);
  function submit(reverse = false) {
    if (disabled || phase === "pending") return;
    undo(reverse);
    change("pending");
    void run(
      reverse && onUndo ? onUndo : onConfirm,
      () => change(reverse ? "idle" : "success"),
      (e) => {
        change("error");
        onActionError?.(e);
      },
    );
  }
  const { events, holding, ms } = useHold(
    holdDuration,
    disabled || phase !== "confirming",
    () => submit(),
  );
  useLayoutEffect(() => {
    if (moveFocus.current) {
      root.current
        ?.querySelector<HTMLElement>("[data-focus]")
        ?.focus({ preventScroll: true });
      moveFocus.current = false;
    }
  }, [phase]);
  useEffect(() => {
    if (disabled) return;
    if (phase === "success" && resultTimeout > 0) {
      const t = setTimeout(() => change("idle"), resultTimeout);
      return () => clearTimeout(t);
    }
    if (phase !== "confirming") return;
    function outside(e: PointerEvent) {
      if (!root.current?.contains(e.target as Node)) cancel();
    }
    if (cancelOnOutsidePress) document.addEventListener("pointerdown", outside);
    const close =
      confirmTimeout > 0 && !holding
        ? setTimeout(cancel, confirmTimeout)
        : undefined;
    const clock =
      mode === "countdown"
        ? setInterval(() => tick((v) => Math.max(0, v - 1)), 1000)
        : undefined;
    return () => {
      document.removeEventListener("pointerdown", outside);
      clearTimeout(close);
      clearInterval(clock);
    };
  }, [
    phase,
    disabled,
    holding,
    mode,
    confirmTimeout,
    resultTimeout,
    cancelOnOutsidePress,
    cancel,
    change,
  ]);
  const danger = tone === "danger",
    waiting = mode === "countdown" && left > 0;
  return (
    <div
      {...props}
      ref={root}
      className={[s.root, className].join(" ")}
      data-phase={phase}
      data-size={size ?? "md"}
      data-danger={danger}
      onKeyDown={(e) => {
        onKeyDown?.(e);
        if (e.key === "Escape" && (phase === "confirming" || phase === "error"))
          cancel();
      }}
    >
      <motion.div
        layout={!reduced}
        transition={transitionFor("indicator", reduced)}
        className={s.frame}
      >
        <SmoothFace />
        <motion.div
          layout={reduced ? false : "position"}
          transition={transitionFor("indicator", reduced)}
          key={phase}
          className={s.row}
        >
          {phase === "idle" ? (
            <Button
              data-focus=""
              size={size}
              variant={danger ? "destructiveSoft" : "ghost"}
              disabled={disabled}
              onClick={() => {
                tick(Math.ceil(countdown));
                change("confirming");
              }}
            >
              {icon}
              {label}
            </Button>
          ) : phase === "pending" ? (
            <span data-focus="" tabIndex={-1} role="status">
              <Spinner aria-hidden size={15} />
              {pendingLabel}
            </span>
          ) : phase === "success" ? (
            <>
              <span
                role="status"
                tabIndex={-1}
                data-focus={onUndo ? undefined : ""}
              >
                <HugeiconsIcon aria-hidden icon={Tick02Icon} size={17} />
                {doneLabel}
              </span>
              {onUndo && (
                <Button
                  data-focus=""
                  size={size}
                  variant="secondary"
                  disabled={disabled}
                  onClick={() => submit(true)}
                >
                  {undoLabel}
                </Button>
              )}
            </>
          ) : (
            <>
              {phase === "error" ? (
                <span role="alert">{errorLabel}</span>
              ) : (
                prompt && <span>{prompt}</span>
              )}
              <Button
                data-focus=""
                disabled={disabled}
                variant="ghost"
                size={size}
                onClick={cancel}
              >
                {cancelLabel}
              </Button>
              {mode === "hold" && phase === "confirming" ? (
                <Button
                  {...events}
                  size={size}
                  variant={danger ? "destructive" : "primary"}
                  disabled={disabled}
                  data-holding={holding}
                  className={a.hold}
                  style={{ "--hold-duration": ms + "ms" } as CSSProperties}
                >
                  <HoldFill />
                  <ActionLabel phase={String(holding)}>
                    {holding ? holdingLabel : holdLabel}
                  </ActionLabel>
                </Button>
              ) : (
                <Button
                  size={size}
                  variant={danger ? "destructive" : "primary"}
                  disabled={disabled || (phase !== "error" && waiting)}
                  onClick={() => submit(phase === "error" && undoing)}
                >
                  {phase === "error" ? retryLabel : confirmLabel}
                  {waiting && phase === "confirming" && (
                    <span key={left} className={a.phase}>
                      {left}
                    </span>
                  )}
                </Button>
              )}
            </>
          )}
        </motion.div>
      </motion.div>
    </div>
  );
}
