"use client";
import {
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
  useImperativeHandle,
  type Ref,
} from "react";
export function useControl<T, E extends HTMLElement>(
  value: T | undefined,
  initial: T,
  ref: Ref<E> | undefined,
  options?: { form?: string; onReset?: () => void },
) {
  const [local, set] = useState(initial);
  const node = useRef<E>(null);
  useImperativeHandle(ref, () => node.current!, []);
  const restore = useEffectEvent(() => {
    set(initial);
    options?.onReset?.();
  });
  useEffect(() => {
    const field = node.current;
    if (!field) return;
    const form =
      "form" in field
        ? (field as HTMLElement & { form: HTMLFormElement | null }).form
        : field.closest("form");
    const reset = (event: Event) => {
      // Let the host cancel reset before discarding the visible draft.
      queueMicrotask(() => {
        if (!event.defaultPrevented && field === node.current) restore();
      });
    };
    form?.addEventListener("reset", reset);
    return () => form?.removeEventListener("reset", reset);
  }, [options?.form]);
  return [value === undefined ? local : value, set, node] as const;
}
// Portals leave their trigger's theme subtree, including for default-open overlays.
export function usePortalTheme() {
  const [trigger, attach] = useState<HTMLElement | null>(null);
  const [theme, setTheme] = useState<string>();
  useLayoutEffect(() => {
    const parent = trigger?.closest("[data-nook-theme]");
    if (!parent) return;
    const sync = () =>
      setTheme(parent.getAttribute("data-nook-theme") ?? undefined);
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(parent, {
      attributes: true,
      attributeFilter: ["data-nook-theme"],
    });
    return () => observer.disconnect();
  }, [trigger]);
  return [theme, attach] as const;
}
