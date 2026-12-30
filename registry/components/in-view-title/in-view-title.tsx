"use client";
import {
  useLayoutEffect,
  useEffectEvent,
  useRef,
  useState,
  useImperativeHandle,
  type ComponentPropsWithRef,
} from "react";
import {
  TextReveal,
  type TextRevealProps,
} from "../../primitives/text-reveal/text-reveal";
import { useReducedMotion } from "../../foundation/motion";
import s from "../../foundation/kinetic.module.css";
export type InViewTitleProps = Omit<ComponentPropsWithRef<"h2">, "children"> &
  Pick<
    TextRevealProps,
    | "children"
    | "duration"
    | "delay"
    | "direction"
    | "variant"
    | "size"
    | "unit"
    | "stagger"
    | "replay"
  > & {
    as?: "h1" | "h2" | "h3" | "h4" | "h5" | "h6";
    once?: boolean;
    threshold?: number;
    rootMargin?: string;
    root?: Element | null;
    onVisibilityChange?: (visible: boolean) => void;
  };
export function InViewTitle({
  as: Tag = "h2",
  ref,
  children,
  variant,
  unit,
  direction,
  stagger,
  duration,
  delay,
  replay = 0,
  once = true,
  threshold = 0.3,
  rootMargin = "0px",
  root = null,
  onVisibilityChange,
  size = "md",
  className,
  ...props
}: InViewTitleProps) {
  const node = useRef<HTMLHeadingElement>(null);
  useImperativeHandle(ref, () => node.current!);
  const notify = useEffectEvent((next: boolean) => onVisibilityChange?.(next));
  const observeChanges = Boolean(onVisibilityChange);
  const [entry, record] = useState(0);
  const reduced = useReducedMotion();
  useLayoutEffect(() => {
    if (!node.current || typeof IntersectionObserver === "undefined") return;
    const target = node.current;
    // Leave SSR and unsupported environments readable. Arm the pending
    // visual state only after the browser can observe this element.
    if (!target.dataset.entered) target.dataset.waiting = "";
    const amount = Math.max(0, Math.min(1, threshold));
    let visible = false;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const point of entries) {
          const next =
            point.isIntersecting &&
            (point.intersectionRatio >= amount ||
              (point.rootBounds &&
                point.boundingClientRect.height > point.rootBounds.height) ===
                true);
          target.toggleAttribute("data-partial", point.isIntersecting && !next);
          if (next === visible) continue;
          visible = next;
          if (next) {
            delete target.dataset.waiting;
            target.dataset.entered = "";
            record((id) => (once ? 1 : id + 1));
          } else if (!once) {
            target.dataset.waiting = "";
          }
          notify(next);
          if (next && once && !observeChanges) {
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: [0, amount], rootMargin, root },
    );
    observer.observe(target);
    return () => {
      observer.disconnect();
      delete target.dataset.waiting;
    };
  }, [Tag, once, threshold, rootMargin, root, observeChanges]);
  return (
    <Tag
      {...props}
      className={[s.text, s.heading, className].filter(Boolean).join(" ")}
      data-size={size}
      ref={node}
    >
      <TextReveal
        animate={entry > 0 && !reduced}
        variant={variant}
        direction={direction}
        unit={unit}
        stagger={stagger}
        duration={duration}
        delay={delay}
        replay={entry + ":" + replay}
      >
        {children}
      </TextReveal>
    </Tag>
  );
}
