"use client";
import "../../foundation/tokens.css";
import {
  type ReactNode,
  type ReactElement,
  type ComponentPropsWithRef,
  useRef,
  useState,
} from "react";
import { type ControlSize } from "../../foundation/field";
import { RollingValue } from "../../foundation/rolling-value";
import { SmoothFace } from "../../foundation/smooth-face";
import { transitionFor, useReducedMotion } from "../../foundation/motion";
import s from "./notification-center.module.css";
import w from "../../foundation/workflow.module.css";
import { Popover, PopoverClose } from "../../primitives/popover/popover";
import { Spinner } from "../../primitives/spinner/spinner";
import { IconMorph } from "../../primitives/icon-morph/icon-morph";
import { ButtonBase, Button } from "../../primitives/button/button";
import { SegmentedControl } from "../../primitives/segmented-control/segmented-control";
import { Avatar } from "../../primitives/avatar/avatar";
import { motion } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  TickDouble02Icon,
  CheckmarkCircle02Icon,
  Mail01Icon,
  Cancel01Icon,
} from "@hugeicons/core-free-icons";
export type InboxMessage = {
  id: string;
  title: string;
  description?: ReactNode;
  time?: string;
  read?: boolean;
  icon?: ReactNode;
  actor?: { name: string; src?: string };
  group?: string;
};
export type NotificationCenterProps = Omit<
  ComponentPropsWithRef<"div">,
  "defaultValue" | "onChange" | "onSelect" | "children"
> & {
  value?: readonly InboxMessage[];
  defaultValue?: readonly InboxMessage[];
  onChange?: (items: InboxMessage[]) => void;
  onSelect?: (item: InboxMessage) => void;
  onDismiss?: (item: InboxMessage) => void;
  label?: string;
  size?: ControlSize;
  inline?: boolean;
  trigger?: ReactElement;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (v: boolean) => void;
  defaultFilter?: "all" | "unread";
  filter?: "all" | "unread";
  onFilterChange?: (v: "all" | "unread") => void;
  dismissible?: boolean;
  disabled?: boolean;
  loading?: boolean;
  error?: string;
  onRetry?: () => void;
  empty?: ReactNode;
  footer?: ReactNode;
};
export function NotificationCenter({
  value,
  defaultValue = [],
  onChange,
  onSelect,
  onDismiss,
  label = "Notifications",
  size = "md",
  inline = false,
  trigger,
  open,
  defaultOpen,
  onOpenChange,
  defaultFilter = "all",
  filter,
  onFilterChange,
  dismissible = true,
  disabled,
  loading,
  error,
  onRetry,
  empty = "You're all caught up",
  footer,
  className,
  ...props
}: NotificationCenterProps) {
  const [messages, set] = useState(defaultValue),
    [mode, choose] = useState<"all" | "unread">(defaultFilter),
    current = value ?? messages,
    unread = current.filter((n) => !n.read),
    view = filter ?? mode,
    shown = view === "all" ? current : unread,
    reduce = useReducedMotion(),
    filters = useRef<HTMLDivElement>(null);
  function focusFilter() {
    filters.current
      ?.querySelector<HTMLInputElement>("input:checked")
      ?.focus({ preventScroll: true });
  }
  function change(next: InboxMessage[]) {
    set(next);
    onChange?.(next);
  }
  const avatarSize = { sm: 28, md: 32, lg: 36 }[size];
  const body = (
    <div
      {...props}
      className={[w.root, inline && w.panel, s.body, className]
        .filter(Boolean)
        .join(" ")}
      data-size={size}
      data-disabled={disabled}
      aria-busy={loading}
    >
      {inline && <SmoothFace radius={16} />}
      <div className={w.line}>
        <strong className={s.heading}>{label}</strong>
        {!inline && (
          <PopoverClose asChild>
            <Button
              size="sm"
              variant="ghost"
              className={w.action}
              iconOnly
              aria-label="Close notifications"
            >
              <HugeiconsIcon icon={Cancel01Icon} />
            </Button>
          </PopoverClose>
        )}
      </div>
      <div className={s.toolbar}>
        <SegmentedControl
          ref={filters}
          className={s.filters}
          label="Filter notifications"
          value={view}
          size="sm"
          disabled={disabled}
          options={[
            {
              label: "All",
              value: "all",
              "aria-label": "All " + current.length,
              count: <span className={w.time}>{current.length}</span>,
            },
            {
              label: "Unread",
              value: "unread",
              "aria-label": "Unread " + unread.length,
              count: (
                <span className={w.time}>
                  <RollingValue
                    value={unread.length}
                    text={String(unread.length)}
                  />
                </span>
              ),
            },
          ]}
          onChange={(value) => {
            const next = value === "unread" ? "unread" : "all";
            choose(next);
            onFilterChange?.(next);
          }}
        />
        <Button
          className={s.read}
          size="sm"
          variant="ghost"
          disabled={disabled || !!loading || !!error || !unread.length}
          onClick={() => {
            change(current.map((n) => ({ ...n, read: true })));
            focusFilter();
          }}
        >
          <HugeiconsIcon icon={TickDouble02Icon} />
          Read all
        </Button>
      </div>
      {error ? (
        <div className={w.error} role="alert">
          {error}{" "}
          {onRetry && (
            <Button
              disabled={disabled}
              size="sm"
              variant="secondary"
              onClick={onRetry}
            >
              Retry
            </Button>
          )}
        </div>
      ) : loading ? (
        <div className={w.empty} role="status">
          <Spinner size={18} aria-hidden />
          Loading notifications…
        </div>
      ) : !shown.length ? (
        <div className={[w.empty, w.swap].join(" ")} role="status">
          <HugeiconsIcon icon={CheckmarkCircle02Icon} />
          {empty}
        </div>
      ) : (
        <div data-nook-scroll="" className={s.list} key={view}>
          {shown.map((n, i) => (
            <motion.div
              key={n.id}
              layout={reduce ? false : "position"}
              transition={transitionFor("indicator", reduce)}
              className={s.message}
            >
              {n.group && n.group !== shown[i - 1]?.group && (
                <div className={s.group}>{n.group}</div>
              )}
              <div className={s.item} data-read={!!n.read}>
                <ButtonBase
                  className={s.main}
                  disabled={disabled}
                  onClick={() => {
                    change(
                      current.map((t) =>
                        t.id === n.id ? { ...t, read: true } : t,
                      ),
                    );
                    if (view === "unread") focusFilter();
                    onSelect?.(n);
                  }}
                >
                  <SmoothFace radius={8} />
                  <span className={s.sender}>
                    {n.actor ? (
                      <Avatar
                        name={n.actor.name}
                        src={n.actor.src}
                        size={avatarSize}
                      />
                    ) : (
                      <span
                        className={w.icon}
                        style={{ width: avatarSize, height: avatarSize }}
                      >
                        <SmoothFace radius={8} />
                        {n.icon ?? (
                          <HugeiconsIcon icon={Mail01Icon} size={16} />
                        )}
                      </span>
                    )}
                    {!n.read && (
                      <span className={s.dot} role="img" aria-label="Unread" />
                    )}
                  </span>
                  <span className={w.copy}>
                    <span className={w.title}>{n.title}</span>
                    <span className={s.detail}>
                      {n.description && (
                        <span className={w.detail}>{n.description}</span>
                      )}
                      {n.time && <span className={w.time}>{n.time}</span>}
                    </span>
                  </span>
                </ButtonBase>
                {dismissible && (
                  <Button
                    disabled={disabled}
                    className={w.action}
                    size="sm"
                    variant="ghost"
                    iconOnly
                    aria-label={"Dismiss " + n.title}
                    onClick={() => {
                      change(current.filter((t) => t.id !== n.id));
                      focusFilter();
                      onDismiss?.(n);
                    }}
                  >
                    <HugeiconsIcon icon={Cancel01Icon} />
                  </Button>
                )}
              </div>
            </motion.div>
          ))}
        </div>
      )}
      {footer}
    </div>
  );
  return inline ? (
    body
  ) : (
    <Popover
      {...{ label, open, defaultOpen, onOpenChange, size }}
      align="end"
      className={s.popover}
      trigger={
        trigger ?? (
          <Button
            aria-label={label + ", " + unread.length + " unread"}
            disabled={disabled}
            variant="secondary"
            size={size}
          >
            <IconMorph
              name="bell"
              active={!disabled}
              size={size === "sm" ? 15 : size === "lg" ? 19 : 17}
              className={s.bell}
            />
            {label}
            {!!unread.length && (
              <span className={s.count} aria-hidden>
                <RollingValue
                  value={unread.length}
                  text={String(unread.length)}
                />
              </span>
            )}
          </Button>
        )
      }
    >
      {body}
    </Popover>
  );
}
