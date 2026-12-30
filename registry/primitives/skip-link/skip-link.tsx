"use client";
import type { ComponentPropsWithRef } from "react";
import "../../foundation/tokens.css";
import { SmoothFace } from "../../foundation/smooth-face";
import type { ControlSize } from "../../foundation/field";
import ui from "../../foundation/surface.module.css";
import s from "./skip-link.module.css";

export type SkipLinkProps = Omit<ComponentPropsWithRef<"a">, "href"> & {
  href: `#${string}`;
  size?: ControlSize;
  variant?: "solid" | "outline";
  placement?: "start" | "center" | "end";
  alwaysVisible?: boolean;
  updateHash?: boolean;
};
export function SkipLink({
  href,
  size = "md",
  variant = "solid",
  placement = "start",
  alwaysVisible,
  updateHash = false,
  className,
  children = "Skip to main content",
  onClick,
  ...props
}: SkipLinkProps) {
  return (
    <a
      {...props}
      href={href}
      data-size={size}
      data-variant={variant}
      data-placement={placement}
      data-visible={alwaysVisible}
      className={[ui.box, s.link, className].filter(Boolean).join(" ")}
      onClick={(event) => {
        onClick?.(event);
        if (
          event.defaultPrevented ||
          event.ctrlKey ||
          event.metaKey ||
          event.altKey ||
          event.shiftKey
        )
          return;
        let id = href.slice(1);
        try {
          id = decodeURIComponent(id);
        } catch {
          /* A literal percent is valid in an HTML id. */
        }
        const target = event.currentTarget.ownerDocument.getElementById(id);
        if (!target) return;
        if (!updateHash) event.preventDefault();
        if (!target.hasAttribute("tabindex") && target.tabIndex < 0) {
          target.tabIndex = -1;
          target.addEventListener(
            "blur",
            () => {
              if (target.getAttribute("tabindex") === "-1")
                target.removeAttribute("tabindex");
            },
            { once: true },
          );
        }
        target.focus({ preventScroll: true });
        target.scrollIntoView({ block: "start", behavior: "instant" });
      }}
    >
      <SmoothFace />
      {children}
    </a>
  );
}
