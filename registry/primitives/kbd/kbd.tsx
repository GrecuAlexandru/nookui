"use client";
import {
  useEffect,
  useState,
  useSyncExternalStore,
  type ComponentPropsWithRef,
  type ReactNode,
} from "react";
import { Keycap, keyGlyph } from "../../foundation/keycap";
import type { ControlSize } from "../../foundation/field";
import "../../foundation/tokens.css";
import s from "./kbd.module.css";

export type KbdProps = ComponentPropsWithRef<"kbd"> & {
  keys?: string | readonly string[];
  platform?: "mac" | "pc" | "auto";
  variant?: "outline" | "soft" | "plain";
  size?: ControlSize;
  pressed?: boolean;
  listen?: boolean;
  onTrigger?: (event: KeyboardEvent) => void;
  separator?: ReactNode;
};
const aliases: Record<string, string> = {
  ctrl: "control",
  cmd: "meta",
  command: "meta",
  option: "alt",
  return: "enter",
  esc: "escape",
  left: "arrowleft",
  right: "arrowright",
  up: "arrowup",
  down: "arrowdown",
  " ": "space",
  plus: "+",
};
function normalize(name: string) {
  const key = name.toLowerCase();
  return Object.hasOwn(aliases, key) ? aliases[key]! : key;
}
const modifiers = ["control", "meta", "shift", "alt"];
const noop = () => () => {};
export function Kbd({
  keys,
  children,
  platform = "auto",
  variant = "outline",
  size = "md",
  pressed,
  listen,
  onTrigger,
  separator,
  className = "",
  ...props
}: KbdProps) {
  const apple = useSyncExternalStore(
    noop,
    () => /Mac|iPad|iPhone/.test(navigator.platform),
    () => false,
  );
  const mac = platform === "mac" || (platform === "auto" && apple);
  const tokens = (
    typeof keys === "string"
      ? keys
          .split(/\+(?!\s*$)/)
          .map((k) => k.trim())
          .filter(Boolean)
      : (keys ?? (typeof children === "string" ? [children] : []))
  ).map((k) =>
    k.toLowerCase() === "mod" ? (mac ? "meta" : "control") : normalize(k),
  );
  const [held, set] = useState<string[]>([]);
  useEffect(() => {
    if (!listen) return;
    function key(e: KeyboardEvent) {
      const down = e.type === "keydown";
      const active = [e.ctrlKey, e.metaKey, e.shiftKey, e.altKey];
      const mods = modifiers.filter((_, i) => active[i]);
      const physical = /^(Key[A-Z]|Digit\d)$/.test(e.code)
        ? e.code.slice(-1).toLowerCase()
        : normalize(e.key);
      const now =
        down && !modifiers.includes(physical) ? [...mods, physical] : mods;
      set(now);
      if (
        down &&
        !e.repeat &&
        !e.isComposing &&
        tokens.length &&
        tokens.every((t) => now.includes(t)) &&
        now.every((t) => tokens.includes(t))
      )
        onTrigger?.(e);
    }
    const reset = () => set([]);
    window.addEventListener("keydown", key);
    window.addEventListener("keyup", key);
    window.addEventListener("blur", reset);
    return () => {
      window.removeEventListener("keydown", key);
      window.removeEventListener("keyup", key);
      window.removeEventListener("blur", reset);
    };
  }, [listen, onTrigger, tokens]);
  const labels: Record<string, string> = mac
    ? { control: "⌃", meta: "⌘", shift: "⇧", alt: "⌥", enter: "↵" }
    : { control: "Ctrl", meta: "Win" };
  const name = (token: string) =>
    token === "meta"
      ? mac
        ? "Command"
        : "Windows"
      : token === "alt" && mac
        ? "Option"
        : token.replace("arrow", "arrow ");
  return (
    <kbd
      aria-label={tokens.length ? tokens.map(name).join(" + ") : undefined}
      {...props}
      className={s.keys + " " + className}
      data-size={size}
      data-variant={variant}
    >
      {(tokens.length ? tokens : [""]).map((token, i) => (
        <span className={s.pair} key={i}>
          {!!i && separator}
          <Keycap
            pressed={pressed || (!!listen && held.includes(token))}
            variant={variant}
          >
            {token
              ? Object.hasOwn(labels, token)
                ? labels[token]
                : (keyGlyph(token) ?? token[0]!.toUpperCase() + token.slice(1))
              : children}
          </Keycap>
        </span>
      ))}
    </kbd>
  );
}
