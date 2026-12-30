"use client";
import {
  type ComponentPropsWithRef,
  type CSSProperties,
  type ReactNode,
} from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowDown01Icon,
  ArrowUp02Icon,
  SearchAddIcon,
  SearchMinusIcon,
  PinIcon,
  PinOffIcon,
  Copy01Icon,
  Tick02Icon,
  Menu01Icon,
  PlayIcon,
  PauseIcon,
  FavouriteIcon,
  NotificationOff01Icon,
  Notification01Icon,
  Sun03Icon,
  Moon02Icon,
  Add01Icon,
  MinusSignIcon,
  ViewIcon,
  ViewOffSlashIcon,
  Link02Icon,
  Unlink02Icon,
  File02Icon,
  FileCheckIcon,
  StopIcon,
} from "@hugeicons/core-free-icons";
import type { ControlSize } from "./field";
import "./tokens.css";
import s from "./icon-morph.module.css";
const pairs = {
  menu: [Menu01Icon, Menu01Icon],
  chevron: [ArrowDown01Icon, ArrowDown01Icon],
  plus: [Add01Icon, Tick02Icon],
  copy: [Copy01Icon, Tick02Icon],
  play: [PlayIcon, PauseIcon],
  heart: [FavouriteIcon, FavouriteIcon],
  bell: [NotificationOff01Icon, Notification01Icon],
  theme: [Sun03Icon, Moon02Icon],
  visibility: [ViewIcon, ViewOffSlashIcon],
  link: [Unlink02Icon, Link02Icon],
  file: [File02Icon, FileCheckIcon],
  expand: [Add01Icon, MinusSignIcon],
  run: [PlayIcon, StopIcon],
  send: [ArrowUp02Icon, StopIcon],
  zoom: [SearchAddIcon, SearchMinusIcon],
  pin: [PinIcon, PinOffIcon],
} as const;
export type IconMorphProps = Omit<ComponentPropsWithRef<"span">, "children"> & {
  name?: keyof typeof pairs;
  active: boolean;
  size?: ControlSize | "button" | number;
  strokeWidth?: number;
  duration?: number;
  turn?: number;
  icons?: readonly [ReactNode, ReactNode];
  label?: string;
};
export function IconMorph({
  active,
  name = "menu",
  size = "md",
  strokeWidth = 1.75,
  turn = 180,
  duration = 220,
  label,
  icons,
  style,
  className,
  ...props
}: IconMorphProps) {
  const pixels =
    typeof size === "number"
      ? size
      : size === "button"
        ? "var(--btn-icon, 16px)"
        : { sm: 16, md: 20, lg: 24 }[size];
  const kind = icons ? "custom" : name;
  const single =
    kind === "menu" ||
    kind === "chevron" ||
    kind === "heart" ||
    kind === "plus";
  return (
    <span
      aria-hidden={label ? undefined : true}
      aria-label={label}
      role={label ? "img" : undefined}
      {...props}
      data-active={active}
      data-morph={kind}
      className={[s.root, className].filter(Boolean).join(" ")}
      style={
        {
          width: pixels,
          height: pixels,
          "--turn": turn + "deg",
          "--speed": Math.max(0, duration) + "ms",
          ...style,
        } as CSSProperties
      }
    >
      {(
        icons ??
        pairs[name]
          .slice(0, single ? 1 : 2)
          .map((icon, i) => (
            <HugeiconsIcon
              key={i}
              size="100%"
              icon={icon}
              strokeWidth={strokeWidth}
            />
          ))
      ).map((item, i) => (
        <span key={i} aria-hidden>
          {item}
        </span>
      ))}
    </span>
  );
}
