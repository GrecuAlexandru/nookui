"use client";
import { ShortcutHint } from "../../foundation/keycap";
import s from "./tooltip.module.css";

import "../../foundation/tokens.css";
import { Slot, Tooltip as Base } from "radix-ui";
import {
  createContext,
  useContext,
  useEffect,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactElement,
  type ReactNode,
  type ComponentPropsWithRef,
  type Ref,
} from "react";
import { SmoothFace } from "../../foundation/smooth-face";
import { usePortalTheme } from "../../foundation/use-control";
import overlay from "../../foundation/overlay.module.css";
import type { ControlSize } from "../../foundation/field";
import { createHints, type Hint, type Hints, type Tip } from "./hints";
export type TooltipProps = Omit<
  ComponentPropsWithRef<typeof Base.Content>,
  "children" | "content" | "asChild"
> & {
  children: ReactElement;
  content: ReactNode;
  shortcut?: ReactNode;
  size?: ControlSize;
  variant?: "inverse" | "surface";
  arrow?: boolean;
  delay?: number;
  disabled?: boolean;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  container?: HTMLElement;
  theme?: "light" | "dark";
};
const Shared = createContext<Hints | null>(null);

/** Inside a TooltipGroup, hints share one bubble. A hint that manages its own
 *  opening with `open` or `defaultOpen` stays separate. */
export function Tooltip({
  variant = "inverse",
  size = "md",
  arrow = false,
  delay = 300,
  sideOffset = 7,
  collisionPadding = 10,
  ...rest
}: TooltipProps) {
  const hints = useContext(Shared);
  const props = {
    ...rest,
    variant,
    size,
    arrow,
    delay,
    sideOffset,
    collisionPadding,
  };
  return hints && rest.open === undefined && rest.defaultOpen === undefined ? (
    <Member hints={hints} {...props} />
  ) : (
    <Single {...props} />
  );
}

function Single({
  children,
  delay,
  disabled,
  open,
  defaultOpen,
  onOpenChange,
  ...tip
}: TooltipProps) {
  const [parent, capture] = usePortalTheme();
  // Keep the Radix root controlled while a drag temporarily suppresses hints.
  // Discard a local opening so releasing the drag won't reopen a stale hint.
  const [localOpen, setLocalOpen] = useState(defaultOpen ?? false);
  if (disabled && localOpen) setLocalOpen(false);
  return (
    <Base.Provider delayDuration={delay}>
      <Base.Root
        open={!disabled && (open ?? localOpen)}
        onOpenChange={(next) => {
          if (disabled) return;
          if (open === undefined) setLocalOpen(next);
          onOpenChange?.(next);
        }}
      >
        <Base.Trigger ref={capture} asChild>
          {children}
        </Base.Trigger>
        <Bubble {...tip} theme={tip.theme ?? parent} />
      </Base.Root>
    </Base.Provider>
  );
}

function Bubble({
  children,
  content,
  shortcut,
  variant,
  size,
  arrow,
  container,
  theme,
  className,
  ...props
}: Omit<Tip, "theme"> & { theme?: string | undefined; children?: ReactNode }) {
  return (
    <Base.Portal container={container}>
      <Base.Content
        {...props}
        data-size={size}
        data-variant={variant}
        data-nook-theme={theme}
        className={[overlay.panel, s.bubble, className]
          .filter(Boolean)
          .join(" ")}
      >
        {children ?? (
          <>
            <SmoothFace radius={9} />
            <Words content={content} shortcut={shortcut} />
          </>
        )}
        {arrow && (
          <Base.Arrow width={10} height={5} className={overlay.arrow} />
        )}
      </Base.Content>
    </Base.Portal>
  );
}

function Words({ content, shortcut }: Pick<Tip, "content" | "shortcut">) {
  return (
    <>
      {content}
      {shortcut && (
        <ShortcutHint className={overlay.keys}>{shortcut}</ShortcutHint>
      )}
    </>
  );
}

/** Share one bubble between the Tooltips inside. It glides to the next trigger
 *  and slides the labels past. Adds no element. A nested group joins the outer
 *  one, so a toolbar made of several groups still has a single bubble. */
export function TooltipGroup({ children }: { children: ReactNode }) {
  const outer = useContext(Shared);
  return outer ? children : <Group>{children}</Group>;
}

function Member({
  hints,
  children,
  disabled = false,
  delay = 0,
  ...tip
}: TooltipProps & { hints: Hints }) {
  const id = useId();
  const node = useRef<HTMLElement>(null);
  const shown = useSyncExternalStore(
    hints.subscribe,
    () => {
      const { open, hint } = hints.get();
      return open && hint?.id === id;
    },
    () => false,
  );
  // The bubble follows label changes, such as Play becoming Pause.
  useLayoutEffect(() => {
    if (node.current) hints.join(id, { node: node.current, tip, disabled });
  });
  useLayoutEffect(() => () => hints.drop(id), [hints, id]);
  return (
    <Slot.Root
      ref={node}
      aria-describedby={shown ? (tip.id ?? hints.name) : undefined}
      onPointerMove={(event) => {
        if (event.pointerType !== "touch") hints.enter(id, delay);
      }}
      onPointerLeave={(event) => hints.leave(id, event.clientX, event.clientY)}
      onPointerDown={hints.hide}
      onClick={hints.hide}
      onFocus={(event) => {
        if (event.target.matches(":focus-visible")) hints.show(id);
      }}
      onBlur={(event) => hints.blur(id, event.relatedTarget)}
    >
      {children}
    </Slot.Root>
  );
}

function Group({ children }: { children: ReactNode }) {
  const name = useId();
  const [hints] = useState(() => createHints(name));
  const { open, hint, past } = useSyncExternalStore(
    hints.subscribe,
    hints.get,
    hints.get,
  );
  const [parent, capture] = usePortalTheme();
  const tip = hint?.tip;
  useEffect(() => hints.place(hint?.id), [hints, hint?.id]);
  return (
    <Shared value={hints}>
      {children}
      <Base.Provider>
        <Base.Root open={open} onOpenChange={hints.dismiss}>
          <Base.Trigger ref={capture} asChild>
            <Anchor node={hint?.node ?? null} />
          </Base.Trigger>
          {hint && tip && (
            <Bubble
              {...tip}
              id={tip.id ?? name}
              theme={tip.theme ?? parent}
              className={[s.shared, tip.className].filter(Boolean).join(" ")}
              onEscapeKeyDown={(event) => {
                tip.onEscapeKeyDown?.(event);
                if (!event.defaultPrevented) hints.hide();
              }}
              onPointerEnter={(event) => {
                tip.onPointerEnter?.(event);
                hints.hold();
              }}
            >
              <Track hints={hints} labels={[...past, hint]} />
            </Bubble>
          )}
        </Base.Root>
      </Base.Provider>
    </Shared>
  );
}

/** Hands Radix the current trigger. The triggers live in the host's toolbar,
 *  so this renders nothing of its own. */
function Anchor({
  node,
  ref,
}: {
  node: HTMLElement | null;
  ref?: Ref<HTMLElement>;
}) {
  // Radix ignores the empty ref before the first hint.
  useImperativeHandle(ref, () => node!, [node]);
  return null;
}

type Spot = { node: HTMLElement; x: number; y: number; w: number; h: number };

/** Labels sit end to end on a strip behind a window. Measurements stay out of
 *  React state, and CSS transitions retarget from wherever the last move was. */
function Track({ hints, labels }: { hints: Hints; labels: readonly Hint[] }) {
  const frame = useRef<HTMLSpanElement>(null);
  const strip = useRef<HTMLSpanElement>(null);
  const spots = useRef(new Map<string, Spot>());
  const last = useRef("");
  const { id, node } = labels[labels.length - 1]!;
  useLayoutEffect(() => {
    hints.mount(frame.current);
    return () => hints.mount(null);
  }, [hints]);
  useLayoutEffect(() => {
    const row = strip.current!;
    const face = frame.current!;
    const box = face.parentElement!;
    const label = row.lastElementChild as HTMLElement;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let queued = 0;
    const fit = () => {
      const w = label.offsetWidth;
      const h = label.offsetHeight;
      const from = spots.current.get(last.current);
      const known = spots.current.get(id);
      if (last.current === id && known?.w === w && known.h === h) return;
      let x = known?.x ?? 0;
      let y = known?.y ?? 0;
      if (!known && from) {
        const a = from.node.getBoundingClientRect();
        const b = node.getBoundingClientRect();
        const dx = b.left + b.width / 2 - a.left - a.width / 2;
        const dy = b.top + b.height / 2 - a.top - a.height / 2;
        const down = Math.abs(dy) > Math.abs(dx);
        x = from.x + (down ? 0 : dx < 0 ? -w : from.w);
        y = from.y + (down ? (dy < 0 ? -h : from.h) : 0);
        // A quick change of direction can reuse space from an older label.
        [...row.children].forEach((child) => {
          const old = child as HTMLElement;
          const spot = spots.current.get(old.dataset.hint!);
          if (!spot || spot === from) return;
          if (
            spot.x < x + w &&
            x < spot.x + spot.w &&
            spot.y < y + h &&
            y < spot.y + spot.h
          )
            old.style.visibility = "hidden";
        });
      }
      spots.current.set(id, { node, x, y, w, h });
      last.current = id;
      if (from) {
        box.dataset.glide = "";
        clearTimeout(timer);
        timer = setTimeout(() => {
          delete box.dataset.glide;
          spots.current = new Map([[id, spots.current.get(id)!]]);
          hints.settle();
        }, 240);
      }
      label.style.visibility = "";
      label.style.left = x + "px";
      label.style.top = y + "px";
      row.style.translate = -x + "px " + -y + "px";
      // The content box takes its final size at once so Radix can place it.
      for (const target of [box, face]) {
        target.style.width = w + "px";
        target.style.height = h + "px";
      }
    };
    fit();
    const stop = () => {
      clearTimeout(timer);
      cancelAnimationFrame(queued);
    };
    if (typeof ResizeObserver === "undefined") return stop;
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(queued);
      queued = requestAnimationFrame(fit);
    });
    observer.observe(label);
    return () => {
      stop();
      observer.disconnect();
    };
  }, [hints, id, node]);
  return (
    <span ref={frame} className={s.frame}>
      <SmoothFace radius={9} />
      <span className={s.window}>
        <span ref={strip} className={s.strip}>
          {labels.map(({ id: key, tip }) => (
            <span
              key={key}
              className={s.label}
              data-hint={key}
              data-size={tip.size}
              aria-hidden={key === id ? undefined : true}
            >
              <Words content={tip.content} shortcut={tip.shortcut} />
            </span>
          ))}
        </span>
      </span>
    </span>
  );
}
