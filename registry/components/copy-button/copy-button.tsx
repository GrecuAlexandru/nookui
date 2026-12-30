"use client";
import { Button, type ButtonProps } from "../../primitives/button/button";
import { IconMorph } from "../../primitives/icon-morph/icon-morph";
import { HugeiconsIcon } from "@hugeicons/react";
import { AlertCircleIcon } from "@hugeicons/core-free-icons";
import { useTask } from "../../foundation/use-task";
import s from "../../foundation/action.module.css";
export type CopyButtonProps = Omit<
  ButtonProps,
  "value" | "children" | "onCopy"
> & {
  value: string;
  label?: string;
  copiedLabel?: string;
  errorLabel?: string;
  resetAfter?: number;
  showIcon?: boolean;
  onCopied?: (value: string) => void;
  onCopyError?: (error: unknown) => void;
  writeText?: (value: string) => Promise<void>;
};
export function CopyButton({
  value,
  label = "Copy",
  copiedLabel = "Copied",
  errorLabel = "Retry copy",
  resetAfter,
  iconOnly,
  showIcon = true,
  writeText = (text) => navigator.clipboard.writeText(text),
  onCopied,
  onCopyError,
  onClick,
  variant = "secondary",
  ...props
}: CopyButtonProps) {
  const { phase, run } = useTask(resetAfter);
  const success = phase === "success",
    error = phase === "error",
    text = success ? copiedLabel : error ? errorLabel : label;
  return (
    <Button
      variant={error ? "destructiveSoft" : variant}
      aria-label={text}
      {...props}
      className={[s.copy, props.className].filter(Boolean).join(" ")}
      iconOnly={iconOnly}
      aria-busy={phase === "pending" || props.loading}
      onClick={(e) => {
        onClick?.(e);
        if (!e.defaultPrevented)
          void run(
            () => writeText(value),
            () => onCopied?.(value),
            onCopyError,
          );
      }}
    >
      <span className={s.reserve}>
        {!iconOnly && (
          <span aria-hidden>
            {showIcon && (
              <span
                style={{
                  display: "inline-block",
                  width: "calc(var(--btn-icon) + 7px)",
                }}
              />
            )}
            {copiedLabel}
          </span>
        )}
        <span className={s.phase}>
          {(showIcon || iconOnly) &&
            (error ? (
              <HugeiconsIcon aria-hidden icon={AlertCircleIcon} />
            ) : (
              <IconMorph
                name="copy"
                active={success}
                style={{ width: "var(--btn-icon)", height: "var(--btn-icon)" }}
              />
            ))}
          {!iconOnly && (
            <span key={text} className={s.phase}>
              {text}
            </span>
          )}
        </span>
      </span>
      <span role="status" className={s.sr}>
        {success ? copiedLabel : error ? errorLabel : ""}
      </span>
    </Button>
  );
}
