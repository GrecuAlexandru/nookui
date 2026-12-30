"use client";
import { ShortcutHint } from "../../foundation/keycap";
import { SelectionTick } from "../../foundation/selection-menu";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { MenuMotion } from "../../foundation/menu-motion";
import motion from "../../foundation/menu-motion.module.css";
import "../../foundation/tokens.css";
import s from "./context-menu.module.css";
import { SmoothFace } from "../../foundation/smooth-face";
import { usePortalTheme } from "../../foundation/use-control";
import { type ControlSize } from "../../foundation/field";
import ui from "../../foundation/surface.module.css";
import overlay from "../../foundation/overlay.module.css";
import { ContextMenu as Base } from "radix-ui";
import type { ReactNode, ComponentPropsWithRef } from "react";
type Action = {
  id: string;
  label: string;
  icon?: ReactNode;
  shortcut?: string;
  danger?: boolean;
  disabled?: boolean;
  items?: readonly ContextAction[];
  onSelect?: () => void;
  keepOpen?: boolean;
  checked?: boolean;
  onChange?: (v: boolean) => void;
};
export type ContextAction = Action | { id: string; separator: true };
export type ContextMenuProps = Omit<
  ComponentPropsWithRef<typeof Base.Trigger>,
  "onSelect"
> & {
  items: readonly ContextAction[];
  size?: ControlSize;
  onAction?: (id: string) => void;
  onOpenChange?: (v: boolean) => void;
  container?: HTMLElement;
  theme?: "light" | "dark";
  modal?: boolean;
};
export function ContextMenu({
  items,
  size = "md",
  children,
  onAction,
  onOpenChange,
  container,
  theme,
  modal,
  ref,
  ...props
}: ContextMenuProps) {
  const [parent, attach] = usePortalTheme();
  const panel = {
    className: overlay.panel + " " + s.panel + " " + motion.menu,
    "data-nook-theme": theme ?? parent,
    "data-size": size,
    collisionPadding: 10,
    loop: true,
  };
  function render(item: ContextAction): ReactNode {
    if ("separator" in item)
      return <Base.Separator className={s.rule} key={item.id} />;
    const row = {
      className: ui.option,
      disabled: item.disabled,
      "data-danger": item.danger,
      textValue: item.label,
      // Radix converts an unmatched pointerup into a selection. The secondary
      // release that opened this menu can land on its first row.
      onPointerUp: (event: React.PointerEvent) => {
        if (event.button !== 0) event.preventDefault();
      },
    };
    const body = (
      <>
        {item.icon}
        {item.label}
        {item.shortcut && (
          <ShortcutHint className={overlay.keys}>{item.shortcut}</ShortcutHint>
        )}
      </>
    );
    if (item.items)
      return (
        <Base.Sub key={item.id}>
          <Base.SubTrigger {...row}>
            {body}
            <HugeiconsIcon
              aria-hidden
              className={s.chevron}
              icon={ArrowRight01Icon}
              size={14}
              strokeWidth={1.7}
            />
          </Base.SubTrigger>
          <Base.Portal container={container}>
            <Base.SubContent {...panel}>
              <SmoothFace />
              <MenuMotion>
                <div data-nook-scroll="" className={s.list}>
                  {item.items.map(render)}
                </div>
              </MenuMotion>
            </Base.SubContent>
          </Base.Portal>
        </Base.Sub>
      );
    if (item.checked != null)
      return (
        <Base.CheckboxItem
          key={item.id}
          {...row}
          checked={item.checked}
          onCheckedChange={item.onChange}
          onSelect={(e) => e.preventDefault()}
        >
          {body}
          <Base.ItemIndicator className={s.indicator}>
            <SelectionTick />
          </Base.ItemIndicator>
        </Base.CheckboxItem>
      );
    return (
      <Base.Item
        key={item.id}
        {...row}
        onSelect={(e) => {
          if (item.keepOpen) e.preventDefault();
          item.onSelect?.();
          onAction?.(item.id);
        }}
      >
        {body}
      </Base.Item>
    );
  }
  return (
    <Base.Root modal={modal} onOpenChange={onOpenChange}>
      <span ref={attach} style={{ display: "contents" }}>
        <Base.Trigger
          ref={ref}
          tabIndex={props.disabled ? -1 : 0}
          {...props}
          onKeyDown={(e) => {
            props.onKeyDown?.(e);
            if (
              !e.defaultPrevented &&
              !props.disabled &&
              (e.key === "ContextMenu" || (e.shiftKey && e.key === "F10"))
            ) {
              e.preventDefault();
              const rect = e.currentTarget.getBoundingClientRect();
              e.currentTarget.dispatchEvent(
                new MouseEvent("contextmenu", {
                  bubbles: true,
                  cancelable: true,
                  clientX: rect.left + 10,
                  clientY: rect.top + 10,
                }),
              );
            }
          }}
        >
          {children}
        </Base.Trigger>
      </span>
      <Base.Portal container={container}>
        <Base.Content
          {...panel}
          data-nested={items.some(
            (item) => "items" in item && item.items?.length,
          )}
        >
          <SmoothFace />
          <MenuMotion>
            <div data-nook-scroll="" className={s.list}>
              {items.map(render)}
            </div>
          </MenuMotion>
        </Base.Content>
      </Base.Portal>
    </Base.Root>
  );
}
