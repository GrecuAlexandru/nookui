"use client";
import { useLayoutEffect, useRef, type ReactNode } from "react";
import { SmoothFace } from "./smooth-face";
import s from "./menu-motion.module.css";

// Keep the highlight outside the ARIA collection. The underlying primitive
// owns focus, selection, typeahead and scrolling, including virtual focus.
export function MenuMotion({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const bar = ref.current!;
    const viewport = bar.parentElement!;
    let current: HTMLElement | null = null;
    let pointer = false;
    let timeout: number | undefined;
    const update = () => {
      // React Aria surrounds its listbox with hidden focus guards.
      const list = viewport.querySelector<HTMLElement>(":scope > div");
      if (!list) return;
      const focused = list.querySelector<HTMLElement>(
        '[data-highlighted],[data-focused],[role="option"][data-active="true"]',
      );
      const hovered = pointer
        ? list.querySelector<HTMLElement>("[data-hovered]:not([data-disabled])")
        : null;
      const row =
        hovered ??
        focused ??
        list.querySelector<HTMLElement>('[data-state="open"][role="menuitem"]');
      window.clearTimeout(timeout);
      if (!row) {
        timeout = window.setTimeout(
          () => {
            bar.style.opacity = "0";
            current = null;
          },
          pointer ? 48 : 0,
        );
        return;
      }
      // Offset coordinates stay stable as the parent scales in.
      let y = row.offsetTop - list.scrollTop;
      for (
        let p = row.offsetParent;
        p instanceof HTMLElement && p !== list && p !== bar.parentElement;
        p = p.offsetParent
      )
        y += p.offsetTop;
      bar.dataset.glide = String(pointer && !!current && current !== row);
      bar.dataset.danger = String(row.dataset.danger === "true");
      bar.style.transform = "translateY(" + y + "px)";
      bar.style.height = row.offsetHeight + "px";
      bar.style.width = list.clientWidth + "px";
      bar.style.opacity = "1";
      current = row;
    };
    const mouse = () => {
      pointer = true;
    };
    const direct = () => {
      pointer = false;
    };
    const scroll = () => {
      direct();
      update();
    };
    const observer = new MutationObserver(update);
    observer.observe(viewport, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: [
        "data-highlighted",
        "data-focused",
        "data-hovered",
        "data-state",
        "data-active",
      ],
    });
    const resize = new ResizeObserver(scroll);
    resize.observe(viewport);
    viewport.addEventListener("pointermove", mouse, true);
    viewport.addEventListener("scroll", scroll, true);
    viewport.ownerDocument.addEventListener("keydown", direct, true);
    update();
    return () => {
      observer.disconnect();
      resize.disconnect();
      window.clearTimeout(timeout);
      viewport.removeEventListener("pointermove", mouse, true);
      viewport.removeEventListener("scroll", scroll, true);
      viewport.ownerDocument.removeEventListener("keydown", direct, true);
    };
  }, []);
  return (
    <div className={s.viewport}>
      <span aria-hidden="true" ref={ref} className={s.highlight}>
        <SmoothFace radius={7} />
      </span>
      {children}
    </div>
  );
}
