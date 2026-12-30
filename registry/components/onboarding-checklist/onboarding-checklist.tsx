"use client";
import { IconMorph } from "../../primitives/icon-morph/icon-morph";
import "../../foundation/tokens.css";
import {
  type ReactNode,
  type CSSProperties,
  type ComponentPropsWithRef,
  useRef,
  useState,
  useId,
} from "react";
import { type ControlSize } from "../../foundation/field";
import { SmoothFace } from "../../foundation/smooth-face";
import { useTask } from "../../foundation/use-task";
import { RollingValue } from "../../foundation/rolling-value";
import s from "./onboarding-checklist.module.css";
import w from "../../foundation/workflow.module.css";
import { Button } from "../../primitives/button/button";
import { Checkbox } from "../../primitives/checkbox/checkbox";
import { CircularProgress } from "../../primitives/circular-progress/circular-progress";
import { Progress } from "../../primitives/progress/progress";
import { HugeiconsIcon } from "@hugeicons/react";
import { Tick02Icon, Cancel01Icon } from "@hugeicons/core-free-icons";
export type ChecklistStep = {
  id: string;
  title: string;
  description?: ReactNode;
  disabled?: boolean;
  action?: { label: string; onClick: () => unknown };
};
export type OnboardingChecklistProps = Omit<
  ComponentPropsWithRef<"div">,
  "title" | "children" | "defaultValue" | "onChange" | "onComplete"
> & {
  title: string;
  steps: readonly ChecklistStep[];
  doneTitle?: string;
  value?: readonly string[];
  defaultValue?: readonly string[];
  onChange?: (ids: string[]) => void;
  onComplete?: () => void;
  collapsible?: boolean;
  defaultCollapsed?: boolean;
  collapsed?: boolean;
  onCollapsedChange?: (v: boolean) => void;
  hideCompleted?: boolean;
  disabled?: boolean;
  size?: ControlSize;
  variant?: "outline" | "plain" | "soft";
  progress?: "ring" | "solid" | "segments" | "none";
  onDismiss?: () => void;
  errorMessage?: string;
};
export function OnboardingChecklist({
  title,
  steps,
  doneTitle = "All done",
  value,
  defaultValue = [],
  onChange,
  onComplete,
  collapsible = true,
  defaultCollapsed = false,
  collapsed,
  onCollapsedChange,
  hideCompleted,
  disabled,
  size = "md",
  variant = "outline",
  progress = "ring",
  onDismiss,
  errorMessage = "Could not complete this step. Try again.",
  className,
  ...props
}: OnboardingChecklistProps) {
  const [local, set] = useState(defaultValue),
    [hidden, fold] = useState(defaultCollapsed),
    [active, pick] = useState(""),
    task = useTask(),
    current = value ?? local,
    complete = steps.filter((step) => current.includes(step.id)).length,
    done = steps.length > 0 && complete === steps.length,
    diameter = size === "sm" ? 36 : size === "lg" ? 46 : 42,
    ring = progress === "ring" && steps.length > 0,
    nextStep = steps.find(
      (step) => !step.disabled && !current.includes(step.id),
    ),
    closed = collapsible && (collapsed ?? hidden),
    busy = task.phase === "pending",
    id = useId(),
    titleNode = useRef<HTMLSpanElement>(null);
  function change(step: ChecklistStep, checked: boolean) {
    const next = checked
      ? [...current, step.id]
      : current.filter((id) => id !== step.id);
    set(next);
    onChange?.(next);
    if (checked && complete + 1 === steps.length) onComplete?.();
    if (checked && hideCompleted)
      titleNode.current?.focus({ preventScroll: true });
  }
  return (
    <div
      {...props}
      className={[w.root, w.panel, s.card, className].join(" ")}
      data-size={size}
      style={
        {
          ...props.style,
          "--step-icon": ring ? diameter + "px" : undefined,
        } as CSSProperties
      }
      data-variant={variant}
      data-disabled={disabled}
      aria-busy={busy}
    >
      <SmoothFace radius={16} />
      <div className={s.head}>
        {ring && (
          <CircularProgress
            size={diameter}
            strokeWidth={4.5}
            label={title}
            hideLabel
            tone={done ? "success" : "neutral"}
            max={steps.length}
            value={complete}
          >
            {done ? (
              <HugeiconsIcon
                icon={Tick02Icon}
                size={22}
                strokeWidth={2}
                className={w.done}
                color="var(--nook-success)"
              />
            ) : (
              <span className={s.percent}>
                <RollingValue
                  value={complete}
                  text={Math.round((complete * 100) / steps.length) + "%"}
                />
              </span>
            )}
          </CircularProgress>
        )}
        <span
          tabIndex={-1}
          ref={titleNode}
          className={s.heading}
          aria-live="polite"
        >
          <strong key={String(done)} className={done ? w.done : w.swap}>
            {done ? doneTitle : title}
          </strong>
          <span className={s.sr}>
            {complete} of {steps.length} complete
          </span>
          <span className={w.time} aria-hidden="true">
            <RollingValue value={complete} text={String(complete)} /> of{" "}
            {steps.length} complete
          </span>
        </span>
        <div className={s.controls}>
          {collapsible && (
            <Button
              size="sm"
              disabled={disabled}
              className={w.action}
              iconOnly
              variant="ghost"
              aria-label={closed ? "Expand checklist" : "Collapse checklist"}
              aria-expanded={!closed}
              aria-controls={id}
              onClick={() => {
                fold(!closed);
                onCollapsedChange?.(!closed);
              }}
            >
              <IconMorph name="chevron" active={!closed} size="button" />
            </Button>
          )}
          {onDismiss && (
            <Button
              disabled={disabled}
              className={w.action}
              iconOnly
              variant="ghost"
              aria-label="Dismiss checklist"
              onClick={onDismiss}
            >
              <HugeiconsIcon icon={Cancel01Icon} />
            </Button>
          )}
        </div>
      </div>
      {progress !== "none" && progress !== "ring" && steps.length > 0 && (
        <div className={s.progress}>
          <Progress
            hideLabel
            showValue={false}
            size={5}
            tone={done ? "success" : "neutral"}
            variant={progress}
            segments={steps.length}
            value={complete}
            max={steps.length}
            label={title}
          />
        </div>
      )}
      <div
        className={s.collapse}
        id={id}
        inert={closed}
        aria-hidden={closed}
        data-closed={closed}
      >
        <div>
          {steps.map((step) => {
            const checked = current.includes(step.id);
            const hidden = !!hideCompleted && checked;
            return (
              <div
                key={step.id}
                className={s.collapse}
                inert={hidden}
                aria-hidden={hidden}
                data-closed={hidden}
              >
                <div>
                  <div
                    className={s.step}
                    data-checked={checked}
                    data-next={nextStep === step}
                  >
                    <SmoothFace radius={10} />
                    <Checkbox
                      rootClassName={s.check}
                      label={<span className={s.label}>{step.title}</span>}
                      description={step.description}
                      checked={checked}
                      disabled={disabled || busy || step.disabled}
                      size={size}
                      onChange={(e) => {
                        pick("");
                        change(step, e.target.checked);
                      }}
                    />
                    {nextStep === step && !step.action && (
                      <span className={s.next} aria-hidden="true">
                        Next
                      </span>
                    )}
                    {step.action && !checked && (
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={disabled || busy || step.disabled}
                        loading={busy && active === step.id}
                        onClick={() => {
                          pick(step.id);
                          void task.run(
                            () => step.action?.onClick(),
                            () => change(step, true),
                          );
                        }}
                      >
                        {step.action.label}
                      </Button>
                    )}
                    {task.phase === "error" && active === step.id && (
                      <span className={w.error} role="alert">
                        {errorMessage}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
