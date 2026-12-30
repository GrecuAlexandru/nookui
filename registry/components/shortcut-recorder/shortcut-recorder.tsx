"use client";
import { useFitWidth, type WidthMode } from "../../foundation/fit-width";
import { useControl } from "../../foundation/use-control";
import s from "../../foundation/editing.module.css";
import type { ControlSize } from "../../foundation/field";
import "../../foundation/tokens.css";
import { FormField } from "../../primitives/form-field/form-field";
import { SmoothFace } from "../../foundation/smooth-face";
import { Button } from "../../primitives/button/button";
import { Kbd } from "../../primitives/kbd/kbd";
import { useState, type ComponentPropsWithRef } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Cancel01Icon, RefreshIcon } from "@hugeicons/core-free-icons";
import m from "./shortcut-recorder.module.css";
export type ShortcutBinding = { shortcut: string; label: string };
export type ShortcutPlatform = "mac" | "other";
const mods = ["Ctrl", "Alt", "Shift", "Meta"];
export function normalizeShortcut(
  raw: string,
  platform: ShortcutPlatform = "other",
) {
  const keys = raw
    .split("+")
    .map((x) => x.trim().toLowerCase())
    .filter(Boolean)
    .map(
      (k) =>
        (
          ({
            control: "Ctrl",
            ctrl: "Ctrl",
            alt: "Alt",
            option: "Alt",
            shift: "Shift",
            cmd: "Meta",
            command: "Meta",
            meta: "Meta",
            mod: platform === "mac" ? "Meta" : "Ctrl",
          }) as Record<string, string>
        )[k] ?? k[0]!.toUpperCase() + k.slice(1),
    );
  return [
    ...mods.filter((k) => keys.includes(k)),
    ...keys.filter((k) => !mods.includes(k)),
  ].join("+");
}
export function shortcutFromEvent(
  e: Pick<
    KeyboardEvent,
    "key" | "code" | "metaKey" | "ctrlKey" | "altKey" | "shiftKey"
  >,
) {
  const key =
    e.key === " "
      ? "Space"
      : e.code === "Equal"
        ? "="
        : /^(Key[A-Z]|Digit\d)$/.test(e.code)
          ? e.code.replace(/^(Key|Digit)/, "")
          : e.key;
  return normalizeShortcut(
    [
      e.ctrlKey && "Ctrl",
      e.altKey && "Alt",
      e.shiftKey && "Shift",
      e.metaKey && "Meta",
      key,
    ]
      .filter(Boolean)
      .join("+"),
  );
}
export function matchesShortcut(
  e: Parameters<typeof shortcutFromEvent>[0],
  shortcut: string,
  platform: ShortcutPlatform = "other",
) {
  return shortcutFromEvent(e) === normalizeShortcut(shortcut, platform);
}
export function ShortcutKeys({
  shortcut,
  platform = "other",
  pressed,
  size = "md",
}: {
  shortcut: string;
  platform?: ShortcutPlatform;
  pressed?: boolean;
  size?: ControlSize;
}) {
  return (
    <Kbd
      keys={normalizeShortcut(shortcut, platform)}
      platform={platform === "mac" ? "mac" : "pc"}
      pressed={pressed}
      size={size}
    />
  );
}
export type ShortcutRecorderProps = Omit<
  ComponentPropsWithRef<"div">,
  "onChange" | "children" | "defaultValue"
> & {
  widthMode?: WidthMode;
  label: string;
  hideLabel?: boolean;
  value?: string | null;
  defaultValue?: string | null;
  onChange?: (v: string | null, replaced?: ShortcutBinding) => void;
  bindings?: readonly ShortcutBinding[];
  resetValue?: string | null;
  platform?: ShortcutPlatform;
  warnReserved?: boolean;
  requireModifier?: boolean;
  placeholder?: string;
  description?: string;
  error?: string;
  name?: string;
  disabled?: boolean;
  readOnly?: boolean;
  size?: ControlSize;
};
export function ShortcutRecorder({
  widthMode = "fill",
  label,
  hideLabel,
  value,
  defaultValue = null,
  onChange,
  bindings = [],
  resetValue,
  platform,
  requireModifier = true,
  warnReserved = true,
  placeholder = "Record shortcut",
  description,
  error,
  name,
  disabled,
  readOnly,
  size = "md",
  ref,
  ...props
}: ShortcutRecorderProps) {
  const measure = useFitWidth(widthMode);
  const [current, set, node] = useControl<string | null, HTMLDivElement>(
    value,
    defaultValue,
    ref,
    { onReset: cancel },
  );
  const [recording, record] = useState(false),
    [draft, pending] = useState(""),
    [message, tell] = useState(""),
    [conflict, warn] = useState<ShortcutBinding>(),
    [os, setOs] = useState<ShortcutPlatform>("other");
  const system = platform ?? os,
    locked = disabled || readOnly;
  function returnFocus() {
    node.current?.querySelector<HTMLButtonElement>("[aria-pressed]")?.focus();
  }
  function cancel() {
    record(false);
    pending("");
    tell("");
    warn(undefined);
  }
  function save(next: string | null, replaced?: ShortcutBinding) {
    set(next);
    onChange?.(next, replaced);
    cancel();
  }
  return (
    <div
      {...props}
      ref={node}
      onBlur={(e) => {
        props.onBlur?.(e);
        if (!e.currentTarget.contains(e.relatedTarget)) cancel();
      }}
    >
      <FormField
        label={label}
        hideLabel={hideLabel}
        size={size}
        error={error || message}
        description={recording ? "Esc cancels · Backspace clears" : description}
      >
        {(control) => (
          <>
            <div
              className={m.surface}
              data-recording={recording}
              data-width={widthMode}
              data-disabled={disabled}
              data-invalid={!!(error || message)}
            >
              <SmoothFace />
              <Button
                id={control.id}
                aria-describedby={[
                  control.id + "-keys",
                  control["aria-describedby"],
                ]
                  .filter(Boolean)
                  .join(" ")}
                aria-invalid={control["aria-invalid"]}
                className={m.record}
                variant="ghost"
                size={size}
                disabled={locked}
                aria-label={label}
                aria-pressed={recording}
                onClick={() => {
                  if (recording) cancel();
                  else {
                    setOs(
                      /Mac|iPhone|iPad/.test(navigator.platform)
                        ? "mac"
                        : "other",
                    );
                    record(true);
                  }
                }}
                onKeyDown={(e) => {
                  if (!recording) return;
                  if (e.key === "Tab") {
                    if (!conflict) cancel();
                    return;
                  }
                  e.stopPropagation();
                  e.preventDefault();
                  if (e.repeat || e.nativeEvent.isComposing) return;
                  if (e.key === "Escape") {
                    cancel();
                    return;
                  }
                  if (e.key === "Backspace" || e.key === "Delete") {
                    save(null);
                    return;
                  }
                  const key = shortcutFromEvent(e);
                  pending(key);
                  tell("");
                  warn(undefined);
                  if (
                    [
                      "Control",
                      "Shift",
                      "Alt",
                      "Meta",
                      "Dead",
                      "Unidentified",
                    ].includes(e.key)
                  )
                    return;
                  if (
                    requireModifier &&
                    !(e.metaKey || e.ctrlKey || e.altKey)
                  ) {
                    tell("Include Ctrl, Alt or Command.");
                    return;
                  }
                  if (
                    warnReserved &&
                    [
                      "Ctrl+R",
                      "Meta+R",
                      "Ctrl+T",
                      "Meta+T",
                      "Ctrl+W",
                      "Meta+W",
                      "Ctrl+L",
                      "Meta+L",
                    ].includes(key)
                  ) {
                    tell("Reserved by the browser.");
                    return;
                  }
                  const used = bindings.find(
                    (b) => normalizeShortcut(b.shortcut, system) === key,
                  );
                  if (used) {
                    tell("Already used by " + used.label + ".");
                    warn(used);
                    return;
                  }
                  save(key);
                }}
              >
                <span className={widthMode === "content" ? s.fit : m.keyArea}>
                  <span id={control.id + "-keys"} ref={measure}>
                    {recording ? (
                      draft ? (
                        <ShortcutKeys
                          shortcut={draft}
                          platform={system}
                          size={size}
                          pressed
                        />
                      ) : (
                        <span className={m.wait}>Press keys…</span>
                      )
                    ) : current ? (
                      <ShortcutKeys
                        shortcut={current}
                        platform={system}
                        size={size}
                      />
                    ) : (
                      <span className={s.sub}>{placeholder}</span>
                    )}
                  </span>
                </span>
              </Button>
              {resetValue !== undefined && (
                <Button
                  variant="ghost"
                  iconOnly
                  className={m.action}
                  aria-label="Reset shortcut"
                  disabled={locked}
                  size={size}
                  onClick={() => save(resetValue)}
                >
                  <HugeiconsIcon icon={RefreshIcon} />
                </Button>
              )}
              {current && (
                <Button
                  variant="ghost"
                  size={size}
                  iconOnly
                  disabled={locked}
                  className={m.action}
                  aria-label="Clear shortcut"
                  onClick={() => {
                    save(null);
                    returnFocus();
                  }}
                >
                  <HugeiconsIcon icon={Cancel01Icon} />
                </Button>
              )}
            </div>
            {conflict && (
              <div className={s.buttons}>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    cancel();
                    returnFocus();
                  }}
                >
                  Cancel
                </Button>
                <Button
                  size="sm"
                  onClick={() => {
                    save(draft, conflict);
                    returnFocus();
                  }}
                >
                  Replace
                </Button>
              </div>
            )}
            {name && (
              <input
                type="hidden"
                name={name}
                disabled={disabled}
                value={current ?? ""}
              />
            )}
          </>
        )}
      </FormField>
    </div>
  );
}
