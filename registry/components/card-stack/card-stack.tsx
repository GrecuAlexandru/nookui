"use client";
import {
  useRef,
  useLayoutEffect,
  useState,
  type ComponentPropsWithRef,
  type ReactNode,
} from "react";
import { motion, AnimatePresence, useIsPresent } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Tick02Icon,
  Cancel01Icon,
  RotateCcwIcon,
} from "@hugeicons/core-free-icons";
import { Button } from "../../primitives/button/button";
import {
  useValue,
  useSwipe,
  ContentNotice,
  type ContentState,
} from "../../foundation/content";
import { transitionFor, useReducedMotion } from "../../foundation/motion";
import { SmoothFace } from "../../foundation/smooth-face";
import type { ControlSize } from "../../foundation/field";
import ui from "../../foundation/surface.module.css";
import clip from "../../foundation/smooth.module.css";
import s from "./card-stack.module.css";

export type CardDecision = { id: string; action: "pass" | "keep" };
export type CardStackProps<T> = Omit<
  ComponentPropsWithRef<"div">,
  "defaultValue" | "onChange" | "children"
> &
  ContentState & {
    items: readonly T[];
    getKey: (item: T) => string;
    getLabel: (item: T) => string;
    renderCard: (item: T) => ReactNode;
    value?: readonly CardDecision[];
    defaultValue?: readonly CardDecision[];
    onChange?: (value: CardDecision[]) => void;
    onDecide?: (item: T, action: CardDecision["action"]) => void;
    onUndo?: (decision: CardDecision) => void;
    onReset?: () => void;
    size?: ControlSize;
    variant?: "fan" | "straight";
    layers?: number;
    labels?: { pass: string; keep: string };
    disabled?: boolean;
    complete?: ReactNode;
  };

// A manual popover lifts the original card into the browser's top layer.
// Its slot keeps the deck stable, and the card retains its theme, child
// state and single DOM identity even inside a clipped or transformed host.
function StackCard({
  depth,
  fan,
  offset,
  reduced,
  children,
}: {
  depth: number;
  fan: boolean;
  offset: number;
  reduced: boolean;
  children: ReactNode;
}) {
  const present = useIsPresent();
  const face = useRef<HTMLDivElement>(null);
  const lifted = !depth && (offset !== 0 || (!reduced && !present));
  const lower = useRef<(() => void) | null>(null);
  useLayoutEffect(() => {
    if (!lifted) {
      // Keep a canceled drag in the top layer until it springs home.
      if (reduced) lower.current?.();
      return;
    }
    const card = face.current;
    const slot = card?.parentElement;
    if (
      !card ||
      !slot ||
      lower.current ||
      !card.showPopover ||
      !card.isConnected
    )
      return;
    const bounds = slot.getBoundingClientRect();
    slot.style.height = bounds.height + "px";
    card.style.setProperty("--card-left", bounds.left + "px");
    card.style.setProperty("--card-top", bounds.top + "px");
    card.style.setProperty("--card-width", bounds.width + "px");
    card.style.setProperty("--card-height", bounds.height + "px");
    card.setAttribute("popover", "manual");
    card.showPopover();
    lower.current = () => {
      if (card.matches(":popover-open")) card.hidePopover();
      card.removeAttribute("popover");
      slot.style.removeProperty("height");
      lower.current = null;
    };
  }, [lifted, reduced]);
  useLayoutEffect(() => () => lower.current?.(), []);
  return (
    <div className={s.slot} style={{ zIndex: 5 - depth }}>
      <motion.div
        ref={face}
        inert={depth > 0 || !present}
        className={s.card}
        initial={reduced ? false : { scale: 0.9, opacity: 0 }}
        animate={{
          x: offset,
          y: depth * 9,
          scale: 1 - depth * 0.04,
          opacity: 1,
          rotate: reduced
            ? 0
            : depth
              ? fan
                ? depth % 2
                  ? 2
                  : -2
                : 0
              : offset * 0.035,
        }}
        variants={{
          leave: (distance = 0) =>
            reduced || depth || !distance
              ? { opacity: 0, transition: transitionFor("toggle", reduced) }
              : {
                  x: distance,
                  y: -Math.min(64, Math.abs(distance) * 0.06),
                  rotate: Math.sign(distance) * 16,
                  transition: transitionFor("toggle", false),
                },
        }}
        exit="leave"
        onAnimationComplete={() => {
          if (!lifted) lower.current?.();
        }}
        transition={offset ? { duration: 0 } : transitionFor("toggle", reduced)}
      >
        <SmoothFace />
        <div className={clip.clip + " " + s.content}>{children}</div>
      </motion.div>
    </div>
  );
}

export function CardStack<T>({
  items,
  getKey,
  getLabel,
  renderCard,
  value,
  defaultValue = [],
  onChange,
  onDecide,
  onUndo,
  onReset,
  labels = { pass: "Pass", keep: "Keep" },
  disabled,
  size = "md",
  variant = "fan",
  layers = 3,
  complete = "All reviewed",
  loading,
  error,
  onRetry,
  emptyMessage = "No cards",
  className = "",
  onKeyDown,
  ...props
}: CardStackProps<T>) {
  const [history, change] = useValue<readonly CardDecision[]>(
    value,
    defaultValue,
    (next) => onChange?.([...next]),
  );
  const decided = new Set(history.map((h) => h.id));
  const remaining = items.filter((item) => !decided.has(getKey(item)));
  const reduced = useReducedMotion(),
    root = useRef<HTMLDivElement>(null);
  const busy = !!(loading || error || !items.length);
  const rtl = () =>
    root.current && getComputedStyle(root.current).direction === "rtl";
  const [flight, depart] = useState(0);
  function decide(action: CardDecision["action"]) {
    if (disabled || busy || !remaining.length) return;
    const item = remaining[0]!;
    const right = (action === "keep") !== !!rtl();
    const deck = root.current?.getBoundingClientRect();
    // Allow room for the trailing corner of the tilted card to clear.
    const extra = (deck?.height ?? 0) * 0.3;
    depart(
      right
        ? window.innerWidth - (deck?.left ?? 0) + extra
        : -(deck?.right ?? window.innerWidth) - extra,
    );
    change([...history, { id: getKey(item), action }]);
    onDecide?.(item, action);
    if (remaining.length === 1) root.current?.focus({ preventScroll: true });
  }
  function undo() {
    const last = history.at(-1);
    if (last && !disabled) {
      change(history.slice(0, -1));
      onUndo?.(last);
    }
  }
  const swipe = useSwipe(
    (dir) => decide((dir === 1) !== !!rtl() ? "keep" : "pass"),
    disabled || busy || !remaining.length,
  );
  const offset = swipe.offset;
  return (
    <div
      {...props}
      className={[ui.box, s.frame, className].join(" ")}
      data-size={size}
      role="group"
      aria-label={props["aria-label"] ?? "Review cards"}
      aria-busy={loading}
    >
      {busy ? (
        <ContentNotice {...{ loading, error, onRetry, emptyMessage }} />
      ) : (
        <>
          <div
            ref={root}
            tabIndex={disabled ? -1 : 0}
            className={s.deck}
            aria-disabled={disabled}
            {...swipe.handlers}
            onKeyDown={(e) => {
              onKeyDown?.(e);
              if (
                e.defaultPrevented ||
                disabled ||
                e.target !== e.currentTarget ||
                e.repeat
              )
                return;
              if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
                e.preventDefault();
                decide((e.key === "ArrowRight") !== !!rtl() ? "keep" : "pass");
              }
              if (e.key === "Backspace") {
                e.preventDefault();
                undo();
              }
            }}
          >
            <AnimatePresence initial={false} custom={flight}>
              {remaining
                .slice(0, Math.max(1, Math.min(5, layers)))
                .map((item, i) => (
                  <StackCard
                    key={getKey(item)}
                    depth={i}
                    offset={i ? 0 : offset}
                    fan={variant === "fan"}
                    reduced={reduced}
                  >
                    {renderCard(item)}
                  </StackCard>
                ))}
            </AnimatePresence>
            {!remaining.length && (
              <div className={s.done}>
                {complete}
                <Button
                  size="sm"
                  variant="outline"
                  disabled={disabled}
                  onClick={() => {
                    change([]);
                    onReset?.();
                    root.current?.focus();
                  }}
                >
                  Start over
                </Button>
              </div>
            )}
          </div>
          <div className={s.actions}>
            <Button
              size={size}
              variant="outline"
              disabled={disabled || !remaining.length}
              onClick={() => decide("pass")}
            >
              <HugeiconsIcon icon={Cancel01Icon} aria-hidden />
              {labels.pass}
            </Button>
            <Button
              size={size}
              variant="ghost"
              iconOnly
              aria-label="Undo decision"
              disabled={disabled || !history.length}
              onClick={undo}
            >
              <HugeiconsIcon icon={RotateCcwIcon} aria-hidden />
            </Button>
            <Button
              size={size}
              disabled={disabled || !remaining.length}
              onClick={() => decide("keep")}
            >
              <HugeiconsIcon icon={Tick02Icon} aria-hidden />
              {labels.keep}
            </Button>
          </div>
          <output className={s.status}>
            {remaining.length ? getLabel(remaining[0]!) + " · " : ""}
            {items.length - remaining.length} of {items.length} reviewed
          </output>
        </>
      )}
    </div>
  );
}
