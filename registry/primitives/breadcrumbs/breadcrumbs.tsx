"use client";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowRight01Icon,
  MoreHorizontalIcon,
} from "@hugeicons/core-free-icons";
import "../../foundation/tokens.css";
import s from "./breadcrumbs.module.css";
import { SmoothFace } from "../../foundation/smooth-face";
import { type ControlSize } from "../../foundation/field";
import ui from "../../foundation/surface.module.css";
import {
  useState,
  useRef,
  useLayoutEffect,
  type ComponentPropsWithRef,
  type ReactNode,
} from "react";
export type BreadcrumbsProps = ComponentPropsWithRef<"nav"> & {
  items: readonly { label: string; href?: string; icon?: ReactNode }[];
  maxItems?: number;
  separator?: ReactNode;
  size?: ControlSize;
};
export function Breadcrumbs({
  items,
  maxItems = Infinity,
  separator = (
    <HugeiconsIcon
      aria-hidden
      icon={ArrowRight01Icon}
      size={14}
      strokeWidth={1.6}
    />
  ),
  size = "md",
  className,
  ...props
}: BreadcrumbsProps) {
  const [expanded, expand] = useState(false);
  const list = useRef<HTMLOListElement>(null);
  useLayoutEffect(() => {
    if (expanded)
      list.current
        ?.querySelector<HTMLElement>("li:not(:first-child) a")
        ?.focus();
  }, [expanded]);
  const shown =
    expanded || items.length <= Math.max(3, maxItems)
      ? items
      : [items[0]!, null, ...items.slice(2 - Math.max(3, maxItems))];
  return (
    <nav
      aria-label="Breadcrumbs"
      {...props}
      className={[ui.stack, s.root, className].filter(Boolean).join(" ")}
      data-size={size}
    >
      <ol ref={list} data-expanded={expanded}>
        {shown.map((item, k) => (
          <li key={k}>
            {k > 0 && (
              <span aria-hidden className={s.separator}>
                {separator}
              </span>
            )}
            {!item ? (
              <button
                className={ui.action + " " + s.more}
                aria-label="Show hidden links"
                type="button"
                onClick={() => expand(true)}
              >
                <SmoothFace radius={6} />
                <HugeiconsIcon
                  icon={MoreHorizontalIcon}
                  aria-hidden
                  size={16}
                />
              </button>
            ) : k === shown.length - 1 ? (
              <span aria-current="page">
                {item.icon}
                {item.label}
              </span>
            ) : item.href ? (
              <a href={item.href} className={s.link}>
                <SmoothFace radius={7} />
                {item.icon}
                {item.label}
              </a>
            ) : (
              <span>
                {item.icon}
                {item.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
