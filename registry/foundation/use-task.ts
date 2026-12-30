"use client";
import { useEffect, useRef, useState } from "react";
export type TaskPhase = "idle" | "pending" | "success" | "error";

// A ref closes the gap before React commits aria-busy. Ignore late results
// after unmount, including when a lab sample has been replaced.
export function useTask(resetAfter = 2000) {
  const [phase, set] = useState<TaskPhase>("idle");
  const locked = useRef(false),
    alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  useEffect(() => {
    if (phase !== "success" || resetAfter <= 0) return;
    const timer = setTimeout(() => set("idle"), resetAfter);
    return () => clearTimeout(timer);
  }, [phase, resetAfter]);
  async function run(
    task: () => unknown,
    onSuccess?: () => void,
    onFailure?: (error: unknown) => void,
  ) {
    if (locked.current) return;
    locked.current = true;
    set("pending");
    try {
      await task();
    } catch (error) {
      if (alive.current) {
        set("error");
        onFailure?.(error);
      }
      return;
    } finally {
      locked.current = false;
    }
    if (alive.current) {
      set("success");
      onSuccess?.();
    }
  }
  return { phase, run };
}
