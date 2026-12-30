"use client";
import { useLayoutEffect, useRef, type CSSProperties } from "react";
import { presets, useReducedMotion } from "./motion";

const display = (x: number) =>
  String(x === 100 ? 100 : Math.min(99, Math.round(x)));

// ARIA always describes the current input. The painted number and geometry
// use the same sample, including when a new target interrupts a turn.
export function useProgress(
  value: number | null | undefined,
  min: number,
  max: number,
  label: string,
  formatValue?: (v: number) => string,
) {
  const v = value == null ? undefined : Math.min(max, Math.max(min, value));
  const target =
    v == null ? null : (100 * (v - min)) / Math.max(Number.EPSILON, max - min);
  const percent = target === null ? "" : display(target);
  const custom = v === undefined ? undefined : formatValue?.(v);
  const surface = useRef<HTMLDivElement>(null);
  const digits = useRef<HTMLSpanElement>(null);
  const spring = useRef({ x: 0, velocity: 0, seen: false });
  const reduced = useReducedMotion();
  useLayoutEffect(() => {
    const el = surface.current!;
    const state = spring.current;
    let frame = 0;
    let observer: IntersectionObserver | undefined;
    const paint = (x: number) => {
      el.style.setProperty("--progress", String(x));
      if (el.dataset.complete !== String(x === 100))
        el.dataset.complete = String(x === 100);
      if (el.dataset.empty !== String(x === 0))
        el.dataset.empty = String(x === 0);
      if (digits.current) {
        const number = display(x);
        if (digits.current.textContent !== number)
          digits.current.textContent = number;
      }
    };
    if (target === null || reduced) {
      state.x = target ?? 0;
      state.velocity = 0;
      state.seen = true;
      paint(target ?? 30);
      return;
    }
    const goal = target;
    function start() {
      state.seen = true;
      let previous = performance.now();
      // Exact critically damped step. Carry velocity through live input,
      // stopping at the goal so a partial upload never appears complete.
      const omega = Math.sqrt(presets.resize.stiffness);
      function tick(now: number) {
        const dt = Math.max(0, now - previous) / 1000;
        previous = now;
        const delta = state.x - goal;
        const b = state.velocity + omega * delta;
        const decay = Math.exp(-omega * dt);
        const next = (delta + b * dt) * decay;
        if (Math.abs(next) < 0.035 || next * delta <= 0) {
          state.x = goal;
          state.velocity = 0;
          paint(goal);
          return;
        }
        state.velocity = (state.velocity - omega * b * dt) * decay;
        state.x = Math.min(100, Math.max(0, goal + next));
        paint(state.x);
        frame = requestAnimationFrame(tick);
      }
      frame = requestAnimationFrame(tick);
    }
    paint(state.x);
    if (state.seen || typeof IntersectionObserver === "undefined") start();
    else {
      observer = new IntersectionObserver((entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer?.disconnect();
          start();
        }
      });
      observer.observe(el);
    }
    return () => {
      observer?.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [target, reduced, custom]);
  return {
    surface,
    digits,
    percent,
    custom,
    busy: v === undefined,
    style: { "--progress": target ?? 30 } as CSSProperties,
    attrs: {
      role: "progressbar",
      "aria-label": label,
      "aria-valuenow": v,
      "aria-valuemin": min,
      "aria-valuemax": max,
      "aria-valuetext": v === undefined ? undefined : (custom ?? percent + "%"),
    },
  };
}
