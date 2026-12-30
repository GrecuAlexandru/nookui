"use client";
import { Tooltip } from "../../primitives/tooltip/tooltip";
import { InsetButton } from "../../primitives/button/button";
import { IconMorph } from "../../primitives/icon-morph/icon-morph";
import { useId, type ReactNode, type ComponentPropsWithRef } from "react";
import { AnimatePresence, motion } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Tick02Icon, AlertCircleIcon } from "@hugeicons/core-free-icons";
import {
  useValue,
  ContentNotice,
  useRetryFocus,
  type ContentState,
} from "../../foundation/content";
import { useReducedMotion, transitionFor } from "../../foundation/motion";
import { SmoothFace } from "../../foundation/smooth-face";
import type { ControlSize } from "../../foundation/field";
import ui from "../../foundation/surface.module.css";
import shared from "../../foundation/content.module.css";
import s from "./timeline.module.css";

export type TimelineEvent = {
  id: string;
  title: ReactNode;
  at: string | number;
  description?: ReactNode;
  detail?: ReactNode;
  icon?: ReactNode;
  tone?: "success" | "danger" | "warning" | "neutral";
  disabled?: boolean;
};
export type TimelineProps = Omit<ComponentPropsWithRef<"div">, "children"> &
  ContentState & {
    events: readonly TimelineEvent[];
    order?: "newest" | "oldest" | "given";
    size?: ControlSize;
    variant?: "plain" | "outline" | "minimal";
    groupByDay?: boolean;
    locale?: string;
    timeZone?: string;
    formatTime?: (date: Date) => ReactNode;
    maxHeight?: number | string;
    expanded?: readonly string[];
    defaultExpanded?: readonly string[];
    onExpandedChange?: (ids: string[]) => void;
  };
export function Timeline({
  events,
  order = "newest",
  size = "md",
  variant = "plain",
  groupByDay,
  locale = "en-US",
  timeZone = "UTC",
  formatTime,
  maxHeight,
  expanded,
  defaultExpanded = [],
  onExpandedChange,
  loading,
  error,
  emptyMessage = "No activity",
  onRetry,
  className = "",
  ...props
}: TimelineProps) {
  const [ids, change] = useValue<readonly string[]>(
    expanded,
    defaultExpanded,
    (next) => onExpandedChange?.([...next]),
  );
  const uid = useId(),
    reduced = useReducedMotion();
  const sorted =
    order === "given"
      ? events
      : [...events].sort(
          (a, b) =>
            (+new Date(a.at) - +new Date(b.at)) * (order === "oldest" ? 1 : -1),
        );
  const { retry, focusOnRecovery } = useRetryFocus(onRetry);
  const day = new Intl.DateTimeFormat(locale, {
      timeZone,
      dateStyle: "medium",
    }),
    clock = new Intl.DateTimeFormat(locale, { timeZone, timeStyle: "short" });
  return (
    <div
      {...props}
      className={[ui.box, s.frame, className].join(" ")}
      data-variant={variant}
      data-size={size}
      aria-busy={loading}
    >
      {variant === "outline" && <SmoothFace />}
      {loading || error || !events.length ? (
        <ContentNotice
          {...{ loading, error, onRetry: retry, emptyMessage }}
          retryRef={focusOnRecovery}
        />
      ) : (
        <ol
          data-nook-scroll=""
          ref={focusOnRecovery}
          tabIndex={-1}
          style={{ maxHeight }}
        >
          <AnimatePresence initial={false}>
            {sorted.map((event, i) => {
              const date = new Date(event.at),
                open = ids.includes(event.id),
                detailId = uid + event.id;
              const title = (
                <>
                  <span className={s.text}>
                    {event.title}
                    {event.description && <small>{event.description}</small>}
                  </span>
                  <Tooltip content={day.format(date)}>
                    <time dateTime={date.toISOString()}>
                      {formatTime ? formatTime(date) : clock.format(date)}
                    </time>
                  </Tooltip>
                </>
              );
              return (
                <motion.li
                  key={event.id}
                  layout={reduced ? false : "position"}
                  initial={reduced ? false : { opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={transitionFor("indicator", reduced)}
                >
                  {groupByDay &&
                    (!i ||
                      day.format(new Date(sorted[i - 1]!.at)) !==
                        day.format(date)) && (
                      <strong className={s.day}>{day.format(date)}</strong>
                    )}
                  <div className={s.entry}>
                    <span aria-hidden className={s.mark} data-tone={event.tone}>
                      {variant !== "minimal" &&
                        (event.icon ??
                          (event.tone === "success" ? (
                            <HugeiconsIcon
                              icon={Tick02Icon}
                              size={13}
                              strokeWidth={2}
                            />
                          ) : event.tone && event.tone !== "neutral" ? (
                            <HugeiconsIcon icon={AlertCircleIcon} size={14} />
                          ) : null))}
                    </span>
                    <div>
                      {event.detail != null ? (
                        <>
                          <InsetButton
                            layout="option"
                            radius={7}
                            className={s.line}
                            disabled={event.disabled}
                            aria-expanded={open}
                            aria-controls={detailId}
                            onClick={() =>
                              change(
                                open
                                  ? ids.filter((id) => id !== event.id)
                                  : [...ids, event.id],
                              )
                            }
                          >
                            {title}
                            <IconMorph name="chevron" active={open} size={14} />
                          </InsetButton>
                          <div
                            className={shared.detail}
                            data-open={open}
                            inert={!open}
                            id={detailId}
                          >
                            <div>
                              <div className={s.detail}>{event.detail}</div>
                            </div>
                          </div>
                        </>
                      ) : (
                        <div className={s.line}>{title}</div>
                      )}
                    </div>
                  </div>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ol>
      )}
    </div>
  );
}
