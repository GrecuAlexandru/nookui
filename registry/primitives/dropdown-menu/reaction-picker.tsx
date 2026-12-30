"use client";
import type { ReactElement, ReactNode } from "react";
import { SmoothFace } from "../../foundation/smooth-face";
import {
  DropdownMenu,
  type DropdownMenuProps,
  type MenuItem,
} from "./dropdown-menu";
import s from "./reaction-picker.module.css";

type Option = {
  id: string;
  label: string;
  icon: ReactNode;
  checked?: boolean;
  disabled?: boolean;
};

type Props = Pick<
  DropdownMenuProps,
  "open" | "onOpenChange" | "onCloseAutoFocus" | "size"
> & {
  children: ReactElement;
  label: string;
  options: readonly Option[];
  onPick: (id: string) => void;
};

// Shared keyboard model for reaction toggles and single-use emoji insertion.
// A missing checked value denotes a command, not a checkable item.
export function ReactionPicker({
  label,
  children,
  options,
  onPick,
  ...props
}: Props) {
  return (
    <DropdownMenu
      {...props}
      aria-label={label}
      aria-orientation="horizontal"
      align="center"
      side="top"
      className={s.picker}
      onKeyDownCapture={(e) => {
        if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
        const menu = e.currentTarget;
        const entries = Array.from(
          menu.querySelectorAll<HTMLElement>(
            '[role^="menuitem"]:not([data-disabled])',
          ),
        );
        if (!entries.length) return;
        e.preventDefault();
        e.stopPropagation();
        const next = (e.key === "ArrowRight") !== menu.matches(":dir(rtl)");
        const current = entries.indexOf(
          menu.ownerDocument.activeElement as HTMLElement,
        );
        const start = current < 0 && !next ? 0 : current;
        entries[
          (start + (next ? 1 : -1) + entries.length) % entries.length
        ]?.focus();
      }}

      items={options.map(({ checked, icon, ...option }): MenuItem => {
        const entry = {
          ...option,
          icon: (
            <span className={s.choice} aria-hidden>
              <SmoothFace radius={8} />
              {icon}
            </span>
          ),
        };
        const pick = () => onPick(option.id);
        return checked === undefined
          ? { ...entry, onSelect: pick }
          : { ...entry, type: "checkbox", checked, onChange: pick };
      })}
    >
      {children}
    </DropdownMenu>
  );
}
