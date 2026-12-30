import type { ReactNode } from "react";
import { SmoothFace } from "./smooth-face";
import s from "./keycap.module.css";

export function Keycap({
  variant = "outline",
  pressed,
  children,
}: {
  variant?: "outline" | "soft" | "plain";
  pressed?: boolean;
  children: ReactNode;
}) {
  return (
    <span className={s.cap} data-variant={variant} data-pressed={pressed}>
      {variant !== "plain" && <SmoothFace radius="scaled" />}
      {children}
    </span>
  );
}

const glyphs: Record<string, string> = {
  arrowleft: "←",
  arrowright: "→",
  arrowup: "↑",
  arrowdown: "↓",
  escape: "Esc",
  tab: "Tab",
  backspace: "⌫",
  delete: "Del",
  pageup: "PgUp",
  pagedown: "PgDn",
  capslock: "Caps",
};
export function keyGlyph(name: string) {
  const lower = name.toLowerCase();
  return Object.hasOwn(glyphs, lower) ? glyphs[lower] : undefined;
}

// Hints preserve the host’s platform and binding. A trailing badge, time
// stamp or custom React node in the same slot is not a keyboard chord.
const key =
  /^(?:.|F\d{1,2}|Ctrl|Control|Alt|Cmd|Command|Option|Shift|Meta|Mod|Win|Esc(?:ape)?|Tab|Space|Enter|Return|Del(?:ete)?|Backspace|Home|End|PgUp|PgDn|Insert|Caps)$/iu;
export function ShortcutHint({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const keys =
    typeof children === "string"
      ? (children.match(/[⌘⇧⌥⌃]|[^⌘⇧⌥⌃+\s]+|\+(?=\s*$)/gu) ?? [])
      : [];
  if (!keys.length || !keys.every((k) => key.test(k) || keyGlyph(k))) {
    return <span className={className}>{children}</span>;
  }
  return (
    <kbd
      aria-label={keys.join(" + ")}
      className={[s.hint, className].filter(Boolean).join(" ")}
    >
      {keys.map((k, i) => (
        <Keycap key={i}>{keyGlyph(k) ?? k}</Keycap>
      ))}
    </kbd>
  );
}
