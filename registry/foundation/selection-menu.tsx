import type { ReactNode } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Tick02Icon } from "@hugeicons/core-free-icons";
import { SmoothFace } from "./smooth-face";
import { MenuMotion } from "./menu-motion";
import motion from "./menu-motion.module.css";
import s from "./selection-menu.module.css";

export const selectionPanel = s.panel + " " + motion.menu;
export const selectionList = s.list;
export const selectionRow = s.row;
export type SelectionIndicator = "check" | "dot" | "bar" | "tint";

// Keep the listbox in the host's collection context. Select manages values
// through React Aria while Time Picker also permits segmented keyboard edits.
export function SelectionMenu({ children }: { children: ReactNode }) {
  return (
    <>
      <SmoothFace />
      <MenuMotion>{children}</MenuMotion>
    </>
  );
}

export function SelectionTick({ className }: { className?: string }) {
  return (
    <HugeiconsIcon
      aria-hidden
      data-selection-tick=""
      icon={Tick02Icon}
      size={16}
      strokeWidth={2}
      className={className}
    />
  );
}

export function SelectionIndicatorMark({
  indicator = "check",
}: {
  indicator?: SelectionIndicator;
}) {
  if (indicator === "tint") return null;
  return indicator === "check" ? (
    <SelectionTick className={s.marker} />
  ) : (
    <span aria-hidden className={s.marker} />
  );
}
