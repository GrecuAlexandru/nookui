"use client";
import { IconMorph } from "../../foundation/icon-morph";
import "../../foundation/tokens.css";
import s from "./navigation-menu.module.css";
import { SmoothFace } from "../../foundation/smooth-face";
import { type ControlSize } from "../../foundation/field";
import ui from "../../foundation/surface.module.css";
import { NavigationMenu as Base } from "radix-ui";
import { useId, type ReactNode, type ComponentPropsWithRef } from "react";
import rail from "../../foundation/rail.module.css";
import { useReducedMotion, transitionFor } from "../../foundation/motion";
import { motion } from "motion/react";
type Link = {
  label: string;
  href: string;
  description?: string;
  icon?: ReactNode;
};
export type NavigationMenuProps = Omit<
  ComponentPropsWithRef<typeof Base.Root>,
  "children" | "onChange"
> & {
  label: string;
  items: readonly (
    Link | { label: string; links: readonly Link[]; disabled?: boolean }
  )[];
  size?: ControlSize;
  variant?: "underline" | "surface" | "soft";
  active?: string;
  onChange?: (value: string) => void;
};
export function NavigationMenu({
  label,
  items,
  size = "md",
  active,
  variant = "underline",
  orientation = "horizontal",
  onChange,
  className,
  ...props
}: NavigationMenuProps) {
  const id = useId(),
    reduced = useReducedMotion();
  const indicator = (
    <motion.span
      aria-hidden
      layoutId={reduced ? undefined : id}
      className={rail.indicator}
      transition={transitionFor("navigation", reduced)}
    >
      {variant !== "underline" && <SmoothFace radius={8} />}
    </motion.span>
  );
  function link(i: Link, nested = false) {
    const current = active === i.href;
    return (
      <Base.Link
        key={i.href}
        active={current}
        data-selected={current}
        href={i.href}
        className={nested ? s.subLink : rail.item}
      >
        {nested ? <SmoothFace radius={8} /> : current && indicator}
        {i.icon}
        <span>
          {i.label}
          {i.description && <small>{i.description}</small>}
        </span>
      </Base.Link>
    );
  }
  return (
    <Base.Root
      aria-label={label}
      orientation={orientation}
      {...props}
      className={[ui.stack, s.root, className].filter(Boolean).join(" ")}
      onValueChange={onChange ?? props.onValueChange}
      data-size={size}
    >
      <Base.List
        className={rail.rail + " " + s.list}
        data-size={size}
        data-variant={variant}
        data-orientation={orientation}
      >
        {variant === "surface" && (
          <li role="presentation" className={s.face}>
            <SmoothFace />
          </li>
        )}
        {items.map((i) => (
          <Base.Item value={i.label} key={i.label}>
            {"links" in i ? (
              <>
                <Base.Trigger
                  disabled={i.disabled}
                  className={rail.item}
                  data-selected={i.links.some((l) => l.href === active)}
                >
                  {i.links.some((l) => l.href === active) && indicator}
                  {i.label}
                  <IconMorph
                    name="chevron"
                    active={false}
                    size={14}
                    data-disclosure=""
                    duration={160}
                    strokeWidth={1.65}
                  />
                </Base.Trigger>
                <Base.Content className={ui.box + " " + s.content}>
                  <SmoothFace />
                  {i.links.map((child) => link(child, true))}
                </Base.Content>
              </>
            ) : (
              link(i)
            )}
          </Base.Item>
        ))}
      </Base.List>
    </Base.Root>
  );
}
