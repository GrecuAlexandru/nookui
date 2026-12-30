"use client";
import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
export function useHold(
  duration: number,
  disabled: boolean,
  onConfirm: () => void,
  onHoldChange?: (active: boolean) => void,
) {
  const [holding, set] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latest = useRef({ onConfirm, onHoldChange });
  useEffect(() => {
    latest.current = { onConfirm, onHoldChange };
  }, [onConfirm, onHoldChange]);
  function end() {
    if (timer.current === null) return;
    clearTimeout(timer.current);
    timer.current = null;
    set(false);
    latest.current.onHoldChange?.(false);
  }
  useEffect(() => {
    if (disabled) end();
    window.addEventListener("blur", end);
    document.addEventListener("visibilitychange", end);
    return () => {
      window.removeEventListener("blur", end);
      document.removeEventListener("visibilitychange", end);
    };
  }, [disabled]);
  useEffect(
    () => () => {
      if (timer.current !== null) clearTimeout(timer.current);
    },
    [],
  );
  const ms = Number.isFinite(duration) ? Math.max(200, duration) : 1100;
  function begin() {
    if (disabled || timer.current !== null) return;
    set(true);
    timer.current = setTimeout(() => {
      end();
      latest.current.onConfirm();
    }, ms);
    latest.current.onHoldChange?.(true);
  }
  return {
    holding,
    ms,
    events: {
      onPointerDown(e: PointerEvent<HTMLButtonElement>) {
        if (e.button !== 0 || !e.isPrimary || disabled) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        begin();
      },
      onPointerMove(e: PointerEvent<HTMLButtonElement>) {
        if (timer.current === null) return;
        const r = e.currentTarget.getBoundingClientRect();
        if (
          e.clientX < r.left ||
          e.clientX > r.right ||
          e.clientY < r.top ||
          e.clientY > r.bottom
        )
          end();
      },
      onPointerUp: end,
      onPointerCancel: end,
      onLostPointerCapture: end,
      onBlur: end,
      onKeyDown(e: KeyboardEvent<HTMLButtonElement>) {
        if (e.key === "Escape") end();
        if (e.key === " " || e.key === "Enter") {
          e.preventDefault();
          if (!e.repeat) begin();
        }
      },
      onKeyUp(e: KeyboardEvent<HTMLButtonElement>) {
        if (e.key === " " || e.key === "Enter") end();
      },
    },
  };
}
