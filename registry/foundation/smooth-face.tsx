"use client";
import { useId, useRef, useLayoutEffect } from "react";
import { smoothPath } from "./smooth";
import styles from "./smooth.module.css";

export function SmoothFace({
  className = styles.face,
  ringClassName = styles.ring,
  radius = 11,
}: {
  className?: string | undefined;
  ringClassName?: string | undefined;
  radius?: number | "scaled";
}) {
  const id = useId();
  const face = useRef<SVGSVGElement>(null);
  const path = useRef<SVGPathElement>(null);
  useLayoutEffect(() => {
    const svg = face.current;
    const outline = path.current;
    if (!svg || !outline) return;
    // Keep measurements out of React state. Only the decorative SVG changes.
    const draw = ({ width, height }: DOMRectReadOnly) => {
      if (!width || !height) return;
      // Default faces fill their host and offset the path inside the viewBox so
      // Chromium snaps the SVG and sibling marks from the same origin.
      const inset =
        parseFloat(
          getComputedStyle(svg).getPropertyValue("--smooth-face-inset"),
        ) || 0;
      svg.setAttribute("viewBox", `${-inset} ${-inset} ${width} ${height}`);
      outline.setAttribute(
        "d",
        smoothPath(width - inset * 2, height - inset * 2, radius),
      );
      // A lowercase marker reliably invalidates the first-paint fallback in Chromium.
      svg.dataset.measured = "";
    };
    draw(svg.getBoundingClientRect());
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) draw(entry.contentRect);
    });
    observer.observe(svg);
    return () => observer.disconnect();
  }, [radius]);
  return (
    <svg
      ref={face}
      data-smooth={radius}
      className={className}
      aria-hidden="true"
      focusable="false"
      preserveAspectRatio="none"
    >
      <g className={ringClassName} fill="none">
        <use href={"#" + id} strokeWidth="9" stroke="var(--nook-focus)" />
        <use
          href={"#" + id}
          strokeWidth="5"
          stroke="var(--nook-surface)"
          fill="var(--nook-surface)"
        />
      </g>
      <path ref={path} id={id} vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
