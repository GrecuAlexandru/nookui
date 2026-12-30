"use client";
import { IconMorph } from "../../foundation/icon-morph";
import "../../foundation/tokens.css";
import s from "./sidebar.module.css";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  PanelLeftOpenIcon,
  PanelLeftCloseIcon,
} from "@hugeicons/core-free-icons";
import { MenuMotion } from "../../foundation/menu-motion";
import { SmoothFace } from "../../foundation/smooth-face";
import { useControl } from "../../foundation/use-control";
import { type ControlSize } from "../../foundation/field";
import ui from "../../foundation/surface.module.css";
import { useState, type ComponentPropsWithRef, type ReactNode } from "react";
export type SidebarItem = {
  id: string;
  label: string;
  icon?: ReactNode;
  count?: ReactNode;
  disabled?: boolean;
  href?: string;
};
export type SidebarProps = Omit<
  ComponentPropsWithRef<"nav">,
  "onChange" | "defaultValue"
> & {
  label: string;
  header?: ReactNode;
  footer?: ReactNode;
  collapsedHeader?: ReactNode;
  collapsedFooter?: ReactNode;
  selection?: "solid" | "soft" | "line";
  renderItem?: (
    item: SidebarItem,
    state: { collapsed: boolean; current: boolean },
  ) => ReactNode;
  groups: readonly {
    label?: string;
    items: readonly SidebarItem[];
  }[];
  value?: string;
  defaultValue?: string;
  onChange?: (v: string) => void;
  collapsed?: boolean;
  defaultCollapsed?: boolean;
  onCollapsedChange?: (v: boolean) => void;
  collapsible?: boolean;
  size?: ControlSize;
  variant?: "plain" | "outline" | "soft";
};
export function Sidebar({
  label,
  header,
  footer,
  collapsedHeader,
  collapsedFooter,
  selection = "solid",
  renderItem,
  groups,
  value,
  defaultValue = "",
  onChange,
  collapsed,
  defaultCollapsed = false,
  onCollapsedChange,
  collapsible = true,
  size = "md",
  variant = "outline",
  ref,
  className,
  ...props
}: SidebarProps) {
  const [current, set, node] = useControl(value, defaultValue, ref);
  const [hovered, hover] = useState<string>();
  const [focused, focus] = useState<string>();
  const [small, toggle] = useControl(collapsed, defaultCollapsed, undefined);
  return (
    <nav
      {...props}
      ref={node}
      aria-label={label}
      data-size={size}
      data-variant={variant}
      data-selection={selection}
      data-collapsed={small}
      className={[ui.box, s.nav, className].filter(Boolean).join(" ")}
    >
      <SmoothFace />
      {(collapsible || (small ? collapsedHeader : header)) && (
        <div className={s.header}>
          {small
            ? collapsedHeader
            : header && <div className={s.name}>{header}</div>}
          {collapsible && (
            <button
              type="button"
              className={ui.action}
              aria-expanded={!small}
              aria-label={small ? "Expand sidebar" : "Collapse sidebar"}
              onClick={() => {
                toggle(!small);
                onCollapsedChange?.(!small);
              }}
            >
              <SmoothFace radius={6} />
              <IconMorph
                active={small}
                size={17}
                className={s.toggle}
                icons={[
                  <HugeiconsIcon
                    icon={PanelLeftCloseIcon}
                    strokeWidth={1.75}
                  />,
                  <HugeiconsIcon icon={PanelLeftOpenIcon} strokeWidth={1.75} />,
                ]}
              />
            </button>
          )}
        </div>
      )}
      <MenuMotion>
        <div className={s.list} data-nook-scroll="">
          {groups.map((g, k) => (
            <div key={k} role="group" aria-label={g.label}>
              {g.label && !small && <div className={s.heading}>{g.label}</div>}
              {g.items.map((i) => {
                const attrs = {
                  className: ui.option + " " + s.item,
                  "data-hovered":
                    !i.disabled && i.id === hovered ? "" : undefined,
                  "data-focused":
                    !i.disabled && i.id === focused ? "" : undefined,
                  onPointerMove: () => !i.disabled && hover(i.id),
                  onPointerLeave: () => hover(undefined),
                  onFocus: () => focus(i.id),
                  onBlur: () => focus(undefined),
                  "aria-current":
                    current === i.id ? ("page" as const) : undefined,
                  "aria-label": i.label,
                  title: small ? i.label : undefined,
                  onClick: () => {
                    set(i.id);
                    onChange?.(i.id);
                  },
                };
                const body = (
                  <>
                    <SmoothFace radius={8} />
                    {renderItem ? (
                      renderItem(i, {
                        collapsed: small,
                        current: i.id === current,
                      })
                    ) : (
                      <>
                        {i.icon ?? (small ? i.label[0] : null)}
                        {!small && (
                          <>
                            <span className={s.name}>{i.label}</span>
                            {i.count != null && <small>{i.count}</small>}
                          </>
                        )}
                      </>
                    )}
                  </>
                );
                return i.href && !i.disabled ? (
                  <a {...attrs} href={i.href} key={i.id}>
                    {body}
                  </a>
                ) : (
                  <button
                    {...attrs}
                    type="button"
                    disabled={i.disabled}
                    key={i.id}
                  >
                    {body}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </MenuMotion>
      {small ? collapsedFooter : footer}
    </nav>
  );
}
