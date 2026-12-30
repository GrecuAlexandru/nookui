"use client";
import rail from "../../foundation/rail.module.css";
import { ShortcutHint } from "../../foundation/keycap";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowRight01Icon, MinusSignIcon } from "@hugeicons/core-free-icons";
import { SelectionTick } from "../../foundation/selection-menu";
import { MenuMotion } from "../../foundation/menu-motion";
import motion from "../../foundation/menu-motion.module.css";
import s from "./dropdown-menu.module.css";

import "../../foundation/tokens.css";
import { DropdownMenu as Base } from "radix-ui";
import {
  type ReactNode,
  type SyntheticEvent,
  type CSSProperties,
  type ReactElement,
  type ComponentPropsWithRef,
} from "react";
import { SmoothFace } from "../../foundation/smooth-face";
import { usePortalTheme } from "../../foundation/use-control";
import overlay from "../../foundation/overlay.module.css";
import type { ControlSize } from "../../foundation/field";
type Entry = {
  id: string;
  label: string;
  description?: string;
  icon?: ReactNode;
  disabled?: boolean;
};
export type MenuItem =
  | { type: "separator"; id: string }
  | { type: "label"; id: string; label: ReactNode }
  | (Entry & {
      type?: "action";
      shortcut?: ReactNode;
      danger?: boolean;
      keepOpen?: boolean;
      onSelect?: () => void;
    })
  | (Entry & { type: "submenu"; items: readonly MenuItem[] })
  | (Entry & {
      type: "checkbox";
      checked: boolean | "indeterminate";
      onChange: (checked: boolean) => void;
    })
  | {
      type: "radio";
      id: string;
      value: string;
      options: readonly Entry[];
      inlineLabel?: string;
      indicator?: ReactNode;
      icon?: ReactNode;
      onChange: (value: string) => void;
    };
export type DropdownMenuProps = Omit<
  ComponentPropsWithRef<typeof Base.Content>,
  "children" | "asChild"
> & {
  children: ReactElement;
  items: readonly MenuItem[];
  size?: ControlSize;
  open?: boolean;
  defaultOpen?: boolean;
  modal?: boolean;
  onOpenChange?: (open: boolean) => void;
  onAction?: (id: string) => void;
  container?: HTMLElement;
  theme?: "light" | "dark";
};
export function DropdownMenu({
  children,
  items,
  size = "md",
  theme,
  container,
  open,
  defaultOpen,
  modal,
  onOpenChange,
  onAction,
  align = "start",
  sideOffset = 6,
  collisionPadding = 10,
  loop = true,
  className,
  ...props
}: DropdownMenuProps) {
  const [parent, capture] = usePortalTheme();
  // Radix opens on pointerdown, which still fires on a disabled slotted button.
  function guardTrigger(event: SyntheticEvent<HTMLElement>) {
    if (event.currentTarget.matches(':disabled, [aria-disabled="true"]'))
      event.preventDefault();
  }
  const panel = {
    "data-nook-theme": theme ?? parent,
    "data-size": size,
    collisionPadding,
    loop,
    className: [overlay.panel, s.menu, motion.menu, className]
      .filter(Boolean)
      .join(" "),
  };
  const body = (entry: Entry, end?: ReactNode) => (
    <>
      {entry.icon}
      <span data-menu-label="">
        {entry.label}
        {entry.description && (
          <span className={s.description}>{entry.description}</span>
        )}
      </span>
      {end}
    </>
  );
  function render(item: MenuItem): ReactNode {
    switch (item.type) {
      case "separator":
        return <Base.Separator className={s.separator} key={item.id} />;
      case "label":
        return (
          <Base.Label className={s.label} key={item.id}>
            {item.label}
          </Base.Label>
        );
      case "submenu":
        return (
          <Base.Sub key={item.id}>
            <Base.SubTrigger className={s.row} disabled={item.disabled}>
              {body(
                item,
                <HugeiconsIcon
                  aria-hidden
                  className={s.next}
                  icon={ArrowRight01Icon}
                  size={15}
                  strokeWidth={1.7}
                />,
              )}
            </Base.SubTrigger>
            <Base.Portal container={container}>
              <Base.SubContent {...panel} sideOffset={6} alignOffset={-5}>
                <SmoothFace />
                <MenuMotion>
                  <div data-nook-scroll="" className={s.scroll}>
                    {item.items.map(render)}
                  </div>
                </MenuMotion>
              </Base.SubContent>
            </Base.Portal>
          </Base.Sub>
        );
      case "checkbox":
        return (
          <Base.CheckboxItem
            className={s.row}
            key={item.id}
            disabled={item.disabled}
            checked={item.checked}
            textValue={item.label}
            onCheckedChange={item.onChange}
            onSelect={(e) => e.preventDefault()}
          >
            {body(
              item,
              <Base.ItemIndicator className={s.indicator} data-menu-mark="">
                {item.checked === "indeterminate" ? (
                  <HugeiconsIcon
                    aria-hidden
                    icon={MinusSignIcon}
                    size={16}
                    strokeWidth={2}
                  />
                ) : (
                  <SelectionTick />
                )}
              </Base.ItemIndicator>,
            )}
          </Base.CheckboxItem>
        );
      case "radio":
        if (item.inlineLabel) {
          const index = item.options.findIndex(
            (option) => option.id === item.value,
          );
          // Keep the same rail as Segmented Control with menuitemradio focus
          // semantics. Nested native radios would escape Radix's roving focus.
          return (
            <Base.RadioGroup
              key={item.id}
              aria-label={item.inlineLabel}
              value={item.value}
              onValueChange={item.onChange}
              className={s.inline}
            >
              <span>
                {item.icon}
                {item.inlineLabel}
              </span>
              <div
                className={[rail.rail, s.strip].join(" ")}
                style={
                  {
                    "--choices": item.options.length,
                    "--selected": index,
                  } as CSSProperties
                }
              >
                <SmoothFace radius={9} />
                {index >= 0 && (
                  <span
                    className={[rail.indicator, s.selected].join(" ")}
                    aria-hidden
                  >
                    <SmoothFace radius={7} />
                  </span>
                )}
                {item.options.map((option) => (
                  <Base.RadioItem
                    key={option.id}
                    className={[rail.item, s.choice].join(" ")}
                    data-selected={option.id === item.value}
                    value={option.id}
                    disabled={option.disabled}
                    aria-label={option.label}
                    title={option.label}
                    textValue={option.label}
                    onSelect={(event) => event.preventDefault()}
                    onKeyDown={(event) => {
                      if (
                        event.key !== "ArrowLeft" &&
                        event.key !== "ArrowRight"
                      )
                        return;
                      const el = event.currentTarget;
                      const choices = Array.from(
                        el.parentElement!.querySelectorAll<HTMLElement>(
                          '[role="menuitemradio"]:not([data-disabled])',
                        ),
                      );
                      const delta =
                        (event.key === "ArrowRight") !== el.matches(":dir(rtl)")
                          ? 1
                          : -1;
                      event.preventDefault();
                      event.stopPropagation();
                      choices[
                        (choices.indexOf(el) + delta + choices.length) %
                          choices.length
                      ]?.focus();
                    }}
                  >
                    {option.icon ?? option.label}
                  </Base.RadioItem>
                ))}
              </div>
            </Base.RadioGroup>
          );
        }
        return (
          <Base.RadioGroup
            key={item.id}
            value={item.value}
            onValueChange={item.onChange}
          >
            {item.options.map((option) => (
              <Base.RadioItem
                key={option.id}
                className={s.row}
                value={option.id}
                disabled={option.disabled}
                textValue={option.label}
              >
                {item.indicator && <SmoothFace radius={7} />}
                {body(
                  option,
                  <Base.ItemIndicator className={s.indicator} data-menu-mark="">
                    {item.indicator ?? <SelectionTick />}
                  </Base.ItemIndicator>,
                )}
              </Base.RadioItem>
            ))}
          </Base.RadioGroup>
        );
      default:
        return (
          <Base.Item
            key={item.id}
            className={s.row}
            data-danger={item.danger}
            disabled={item.disabled}
            onSelect={(e) => {
              if (item.keepOpen) e.preventDefault();
              item.onSelect?.();
              onAction?.(item.id);
            }}
          >
            {body(
              item,
              item.shortcut && (
                <ShortcutHint className={overlay.keys}>
                  {item.shortcut}
                </ShortcutHint>
              ),
            )}
          </Base.Item>
        );
    }
  }
  return (
    <Base.Root
      open={open}
      defaultOpen={defaultOpen}
      modal={modal}
      onOpenChange={onOpenChange}
    >
      <Base.Trigger
        asChild
        ref={capture}
        className={s.trigger}
        onPointerDown={guardTrigger}
        onKeyDown={(event) => {
          if (["Enter", " ", "ArrowDown"].includes(event.key))
            guardTrigger(event);
        }}
      >
        {children}
      </Base.Trigger>
      <Base.Portal container={container}>
        <Base.Content
          {...props}
          {...panel}
          align={align}
          sideOffset={sideOffset}
        >
          <SmoothFace />
          <MenuMotion>
            <div data-nook-scroll="" className={s.scroll} data-menu-items="">
              {items.map(render)}
            </div>
          </MenuMotion>
        </Base.Content>
      </Base.Portal>
    </Base.Root>
  );
}
