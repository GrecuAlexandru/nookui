"use client";
import { IconMorph } from "../../primitives/icon-morph/icon-morph";
import { useState, type ReactNode } from "react";
import { useTask } from "../../foundation/use-task";
import { Spinner } from "../../primitives/spinner/spinner";
import local from "./split-button.module.css";
import { Button, type ButtonProps } from "../../primitives/button/button";
import {
  DropdownMenu,
  type DropdownMenuProps,
} from "../../primitives/dropdown-menu/dropdown-menu";
import { SelectionTick } from "../../foundation/selection-menu";
import { SmoothFace } from "../../foundation/smooth-face";
import { HugeiconsIcon } from "@hugeicons/react";
import { Tick02Icon, RefreshIcon } from "@hugeicons/core-free-icons";
import s from "../../foundation/action.module.css";
type Menu = Omit<DropdownMenuProps, "children">;
type BaseProps = Omit<ButtonProps, "variant"> & {
  variant?: "primary" | "secondary" | "destructive" | "soft";
  menuLabel?: string;
  menuDisabled?: boolean;
  fullWidth?: boolean;
};
export type SplitOption = {
  id: string;
  label: string;
  description?: string;
  icon?: ReactNode;
  disabled?: boolean;
  pendingLabel?: string;
  successLabel?: string;
};
type SelectableProps = Omit<BaseProps, "children" | "iconOnly"> & {
  options: readonly SplitOption[];
  selectedId?: string;
  defaultSelectedId?: string;
  onSelectionChange?: (id: string) => void;
  onExecute: (id: string) => unknown;
  onActionError?: (error: unknown) => void;
  resetAfter?: number;
  retryLabel?: string;
  menu?: Omit<Menu, "items" | "onAction">;
};
type Commands = BaseProps & { menu: Menu };
export type SplitButtonProps = Commands | SelectableProps;

export function SplitButton(props: SplitButtonProps) {
  return "options" in props ? (
    <SelectableSplit {...props} />
  ) : (
    <CommandsSplit {...props} />
  );
}

function SelectableSplit({
  options,
  selectedId,
  defaultSelectedId,
  onSelectionChange,
  onExecute,
  onActionError,
  resetAfter,
  retryLabel = "Retry",
  menu,
  onClick,
  loading,
  disabled,
  menuDisabled,
  className,
  ...props
}: SelectableProps) {
  const [localId, select] = useState(defaultSelectedId);
  const [running, setRunning] = useState<string>();
  const task = useTask(resetAfter);
  const chosen =
    options.find((item) => item.id === (selectedId ?? localId)) ??
    options.find((item) => !item.disabled) ??
    options[0];
  if (!chosen) return null;
  const busy = loading || task.phase === "pending";
  const current =
    task.phase === "pending"
      ? (options.find((i) => i.id === running) ?? chosen)
      : chosen;
  const phase = busy ? "pending" : running === chosen.id ? task.phase : "idle";
  const label =
    phase === "pending"
      ? (current.pendingLabel ?? current.label)
      : phase === "success"
        ? (current.successLabel ?? "Done")
        : phase === "error"
          ? retryLabel
          : current.label;
  const blocked =
    disabled ||
    props["aria-disabled"] === true ||
    props["aria-disabled"] === "true";
  return (
    <CommandsSplit
      {...props}
      className={[s.task, local.main, className].filter(Boolean).join(" ")}
      disabled={disabled || current.disabled}
      menuDisabled={menuDisabled || blocked || busy}
      aria-label={props["aria-label"] ?? label}
      aria-busy={!!busy}
      aria-disabled={!!(blocked || busy)}
      onClick={(event) => {
        onClick?.(event);
        if (event.defaultPrevented) return;
        setRunning(chosen.id);
        void task.run(() => onExecute(chosen.id), undefined, onActionError);
      }}
      menu={{
        ...menu,
        className: [local.menu, menu?.className].filter(Boolean).join(" "),
        items: [
          {
            type: "radio",
            id: "action",
            value: chosen.id,
            options,
            indicator: <SelectionTick />,
            onChange: (id) => {
              if (id === chosen.id) return;
              setRunning(undefined);
              select(id);
              onSelectionChange?.(id);
            },
          },
        ],
      }}
    >
      <span className={s.reserve}>
        {[
          ...new Set([
            retryLabel,
            ...options.flatMap((o) => [
              o.label,
              o.pendingLabel ?? o.label,
              o.successLabel ?? "Done",
            ]),
          ]),
        ].map((text) => (
          <span key={text} className={local.measure} aria-hidden>
            {text}
          </span>
        ))}
        <span
          key={JSON.stringify([current.id, phase])}
          className={s.phase}
          data-success={phase === "success"}
        >
          {phase === "pending" ? (
            <Spinner size={15} aria-hidden />
          ) : phase === "success" || phase === "error" ? (
            <HugeiconsIcon
              icon={phase === "success" ? Tick02Icon : RefreshIcon}
              aria-hidden
            />
          ) : (
            current.icon
          )}
          <span>{label}</span>
        </span>
      </span>
      <span role="status" className={s.sr}>
        {phase !== "idle" && label}
      </span>
    </CommandsSplit>
  );
}
function CommandsSplit({
  children,
  variant = "primary",
  menu,
  menuLabel = "More options",
  menuDisabled,
  fullWidth,
  size,
  disabled,
  loading,
  ...props
}: Commands) {
  return (
    <div
      className={[s.group, local.root].join(" ")}
      data-full={fullWidth}
      data-solid={variant === "primary"}
      data-danger={variant === "destructive"}
      data-soft={variant === "soft"}
    >
      <SmoothFace />
      <Button
        {...props}
        variant={variant}
        size={size}
        disabled={disabled}
        loading={loading}
      >
        {children}
      </Button>
      <DropdownMenu align="end" size={size} {...menu}>
        <Button
          className={local.trigger}
          data-menu=""
          iconOnly
          aria-label={menuLabel}
          size={size}
          disabled={menuDisabled || disabled || loading}
          variant={variant}
        >
          <IconMorph
            name="chevron"
            active={false}
            size="button"
            data-disclosure=""
          />
        </Button>
      </DropdownMenu>
    </div>
  );
}
