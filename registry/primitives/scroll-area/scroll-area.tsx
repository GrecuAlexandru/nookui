"use client";
import { useScrollEdges } from "../../foundation/scroll-edges";
import "../../foundation/tokens.css";
import s from "./scroll-area.module.css";
import smooth from "../../foundation/smooth.module.css";
import { SmoothFace } from "../../foundation/smooth-face";
import { type ControlSize } from "../../foundation/field";
import ui from "../../foundation/surface.module.css";
import { ScrollArea as Base } from "radix-ui";
import {
  useImperativeHandle,
  useRef,
  type ComponentPropsWithRef,
  type Ref,
  type CSSProperties,
} from "react";
export type ScrollAreaProps = Omit<
  ComponentPropsWithRef<typeof Base.Root>,
  "asChild"
> & {
  label: string;
  fadeEdges?: boolean;
  viewportRef?: Ref<HTMLDivElement>;
  orientation?: "vertical" | "horizontal" | "both";
  size?: ControlSize;
  height?: CSSProperties["height"];
  variant?: "plain" | "outline" | "soft";
};
export function ScrollArea({
  label,
  fadeEdges = true,
  orientation = "vertical",
  size = "md",
  height = 180,
  variant = "plain",
  children,
  style,
  viewportRef,
  className,
  ...props
}: ScrollAreaProps) {
  const viewport = useRef<HTMLDivElement>(null);
  useImperativeHandle(viewportRef, () => viewport.current!, []);
  useScrollEdges(viewport, fadeEdges && orientation !== "horizontal");
  function bar(dir: "vertical" | "horizontal") {
    return (
      <Base.Scrollbar orientation={dir} className={s.bar}>
        <Base.Thumb className={s.thumb} />
      </Base.Scrollbar>
    );
  }
  return (
    <Base.Root
      {...props}
      className={[ui.box, s.root, className].filter(Boolean).join(" ")}
      style={{ height, ...style }}
      data-size={size}
      data-variant={variant}
    >
      <SmoothFace />
      <Base.Viewport
        role="region"
        aria-label={label}
        tabIndex={0}
        ref={viewport}
        className={[s.viewport, smooth.clip, smooth.edges].join(" ")}
      >
        {children}
      </Base.Viewport>
      {orientation !== "horizontal" && bar("vertical")}
      {orientation !== "vertical" && bar("horizontal")}
      <Base.Corner />
    </Base.Root>
  );
}
