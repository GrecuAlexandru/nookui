"use client";
import { useLayoutEffect, type RefObject } from "react";

// The first child owns the full scroll extent, including a virtual spacer.
// Only write at boundary crossings, never schedule renders while scrolling.
export function useScrollEdges(
  ref: RefObject<HTMLElement | null>,
  enabled: boolean,
) {
  useLayoutEffect(() => {
    const node = ref.current;
    if (!node || !enabled) return;
    function update() {
      if (!node) return;
      const { scrollHeight, scrollTop, clientHeight } = node;
      node.toggleAttribute("data-fade-top", scrollTop > 1);
      node.toggleAttribute(
        "data-fade-bottom",
        scrollHeight - clientHeight - scrollTop > 1,
      );
    }
    const observer =
      typeof ResizeObserver === "undefined" ? null : new ResizeObserver(update);
    observer?.observe(node);
    if (node.firstElementChild) observer?.observe(node.firstElementChild);
    node.addEventListener("scroll", update, { passive: true });
    update();
    return () => {
      observer?.disconnect();
      node.removeEventListener("scroll", update);
      node.removeAttribute("data-fade-top");
      node.removeAttribute("data-fade-bottom");
    };
  }, [ref, enabled]);
}
