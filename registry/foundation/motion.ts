import { useSyncExternalStore } from "react";
// Perceptual duration in seconds. Real springs retain velocity on reversal.
export function spring(duration: number, bounce: number) {
  const omega = (2 * Math.PI) / duration;
  return {
    type: "spring",
    mass: 1,
    stiffness: omega ** 2,
    damping: 2 * (1 - bounce) * omega,
  } as const;
}
// Motion durations use seconds. Resolve the user's preference at the call site.
const snappy = spring(0.22, 0.15);
export const presets = {
  enter: { duration: 0.22, ease: [0.18, 0.82, 0.26, 1] },
  exit: { duration: 0.15, ease: [0.4, 0, 0.9, 0.6] },
  toggle: snappy,
  indicator: snappy,
  navigation: { type: "spring", visualDuration: 0.16, bounce: 0 },
  resize: { type: "spring", stiffness: 340, damping: 32 },
  layout: { type: "spring", stiffness: 230, damping: 26 },
} as const;
export type Preset = keyof typeof presets;
export function transitionFor(name: Preset, reduced: boolean | null) {
  return reduced ? { duration: 0 } : presets[name];
}

// Listen for OS changes while a page is open, including changes between
// consecutive interactions. The server renders a still first frame.
const preference =
  typeof window === "undefined"
    ? undefined
    : window.matchMedia?.("(prefers-reduced-motion: reduce)");
function subscribe(listener: () => void) {
  preference?.addEventListener("change", listener);
  return () => preference?.removeEventListener("change", listener);
}
const readPreference = () => preference?.matches ?? false;
const still = () => true;
export function useReducedMotion() {
  return useSyncExternalStore(subscribe, readPreference, still);
}
