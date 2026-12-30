"use client";
import {
  useState,
  useLayoutEffect,
  useRef,
  type ComponentPropsWithRef,
  type ReactNode,
} from "react";
import { Button, type ButtonSize } from "../../primitives/button/button";
import {
  DropdownMenu,
  type MenuItem,
} from "../../primitives/dropdown-menu/dropdown-menu";
import { HugeiconsIcon } from "@hugeicons/react";
import { Tooltip, TooltipGroup } from "../../primitives/tooltip/tooltip";
import b from "./button-group.module.css";
import { Tick02Icon, MoreHorizontalIcon } from "@hugeicons/core-free-icons";
import { SmoothFace } from "../../foundation/smooth-face";
import s from "../../foundation/action.module.css";
export type GroupItem = {
  id: string;
  label: string;
  icon?: ReactNode;
  iconOnly?: boolean;
  /** Set after a successful action. The host owns the confirmation lifetime. */
  confirmed?: boolean;
  doneLabel?: string;
  disabled?: boolean;
  pressed?: boolean;
  href?: string;
  onSelect?: () => void;
};
export type ButtonGroupProps = Omit<
  ComponentPropsWithRef<"div">,
  "children"
> & {
  label: string;
  items: readonly GroupItem[];
  menu?: readonly MenuItem[];
  menuLabel?: string;
  variant?: "secondary" | "primary" | "soft";
  size?: ButtonSize;
  orientation?: "horizontal" | "vertical";
  separated?: boolean;
  expanding?: boolean;
  defaultExpanded?: string;
  fullWidth?: boolean;
  collapseLabels?: boolean;
  disabled?: boolean;
  onAction?: (id: string) => void;
};
export function ButtonGroup({
  label,
  items,
  menu,
  menuLabel = "More actions",
  variant = "secondary",
  size = "md",
  orientation,
  separated,
  expanding = false,
  defaultExpanded,
  onPointerLeave,
  onBlur,
  fullWidth,
  collapseLabels,
  disabled,
  onAction,
  className,
  ...props
}: ButtonGroupProps) {
  const [hover, point] = useState<string>();
  const [focus, focusItem] = useState<string>();
  const [touch, tap] = useState<string>();
  const marker = useRef<HTMLSpanElement>(null);
  const expand =
    expanding && !separated && !fullWidth && orientation !== "vertical";
  const available = (id?: string) =>
    items.find((i) => i.id === id && !i.disabled)?.id;
  const active = disabled
    ? undefined
    : (available(hover) ??
      available(focus) ??
      (expand
        ? (available(touch) ??
          available(defaultExpanded) ??
          items.find((i) => !i.disabled)?.id)
        : undefined));
  const index = items.findIndex((i) => i.id === active);
  useLayoutEffect(() => {
    const face = marker.current;
    const root = face?.parentElement;
    if (!face || !root) return;
    const controls = root.querySelectorAll<HTMLElement>(
      ":scope > [data-action]",
    );
    const target = controls[index];
    if (!target) {
      face.removeAttribute("data-visible");
      return;
    }
    const place = () => {
      face.style.transform =
        "translate(" + target.offsetLeft + "px," + target.offsetTop + "px)";
      face.style.width = target.offsetWidth + "px";
      face.style.height = target.offsetHeight + "px";
    };
    place();
    face.dataset.visible = "";
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(place);
    controls.forEach((el) => observer.observe(el));
    observer.observe(root);
    return () => observer.disconnect();
  }, [index, items, expand, separated, orientation, size]);
  return (
    <div
      role="group"
      aria-label={label}
      {...props}
      className={[s.group, b.root, className].join(" ")}
      data-expand={expand}
      onPointerLeave={(e) => {
        point(undefined);
        onPointerLeave?.(e);
      }}
      onBlur={(e) => {
        focusItem(undefined);
        onBlur?.(e);
      }}
      data-size={size}
      data-stack={orientation === "vertical"}
      data-full={fullWidth}
      data-spaced={!!separated}
      data-collapse={!!collapseLabels && !expand}
      data-solid={variant === "primary"}
      data-soft={variant === "soft"}
    >
      {!separated && <SmoothFace />}
      {!separated && !expand && (
        <span aria-hidden className={b.marker} ref={marker}>
          <SmoothFace radius={8} />
        </span>
      )}
      {items.some((i) => i.doneLabel) && (
        <span className={s.sr} role="status">
          {items
            .filter((i) => i.confirmed)
            .map((i) => i.doneLabel)
            .join(", ")}
        </span>
      )}
      <TooltipGroup>
        {items.map((i) => {
          const open = active === i.id;
          const reveal = expand && !!i.icon;
          const compact = !!i.icon && !!i.iconOnly && !reveal;
          const name = (i.confirmed && i.doneLabel) || i.label;
          const events = {
            "data-action": i.id,
            "data-lit": open,
            "data-reveal": reveal,
            onPointerMove: (event: React.PointerEvent) => {
              if (event.pointerType !== "touch") point(i.id);
            },
            onFocus: (event: React.FocusEvent) => {
              if (event.currentTarget.matches(":focus-visible")) {
                point(undefined);
                focusItem(i.id);
              }
            },
          };
          const blocked = disabled || i.disabled,
            choose = () => {
              if (expand) {
                tap(i.id);
                point(undefined);
                focusItem(i.id);
              }
              i.onSelect?.();
              onAction?.(i.id);
            },
            content = (
              <>
                {reveal && (
                  <span className={b.back} aria-hidden>
                    <SmoothFace radius={8} />
                  </span>
                )}
                {i.confirmed && i.icon ? (
                  <HugeiconsIcon
                    className={b.check}
                    icon={Tick02Icon}
                    aria-hidden
                  />
                ) : (
                  i.icon
                )}
                {!compact && (
                  <span
                    className={
                      reveal ? b.reveal : i.icon ? s.caption : undefined
                    }
                  >
                    <span className={b.labels}>
                      {i.doneLabel && (
                        <span aria-hidden className={b.word}>
                          {i.confirmed ? i.label : i.doneLabel}
                        </span>
                      )}
                      <span key={name} className={b.word}>
                        {name}
                      </span>
                    </span>
                  </span>
                )}
              </>
            );
          const control = i.href ? (
            <a
              key={i.id}
              {...events}
              aria-label={name}
              aria-disabled={blocked}
              className={s.link}
              href={blocked ? undefined : i.href}
              onClick={blocked ? undefined : choose}
            >
              {content}
            </a>
          ) : (
            <Button
              key={i.id}
              size={size}
              variant={variant}
              {...events}
              aria-label={name}
              iconOnly={compact}
              aria-pressed={i.pressed}
              disabled={blocked}
              onClick={choose}
            >
              {content}
            </Button>
          );
          return compact && !blocked ? (
            <Tooltip key={i.id} content={name} size={size}>
              {control}
            </Tooltip>
          ) : (
            control
          );
        })}
      </TooltipGroup>
      {menu?.length ? (
        <DropdownMenu align="end" items={menu} onAction={onAction} size={size}>
          <Button
            onPointerMove={() => point(undefined)}
            data-menu=""
            size={size}
            iconOnly
            variant={variant}
            disabled={disabled}
            aria-label={menuLabel}
          >
            <HugeiconsIcon icon={MoreHorizontalIcon} aria-hidden />
          </Button>
        </DropdownMenu>
      ) : null}
    </div>
  );
}
