"use client";
import { Input } from "../../primitives/input/input";
import { AnimatePresence, motion, useIsPresent } from "motion/react";
import { presets, useReducedMotion } from "../../foundation/motion";
import s from "./tag-input.module.css";
import { Feedback } from "../../foundation/feedback";
import "../../foundation/tokens.css";
import { SmoothFace } from "../../foundation/smooth-face";
import { useControl } from "../../foundation/use-control";
import { type ControlSize } from "../../foundation/field";
import ui from "../../foundation/surface.module.css";
import { useId, useState, type Ref } from "react";
import { Badge } from "../../primitives/badge/badge";
export type TagInputProps = {
  ref?: Ref<HTMLInputElement>;
  label: string;
  placeholder?: string;
  name?: string;
  value?: string[];
  defaultValue?: string[];
  onChange?: (values: string[]) => void;
  max?: number;
  disabled?: boolean;
  readOnly?: boolean;
  allowDuplicates?: boolean;
  validate?: (tag: string) => boolean;
  error?: string;
  size?: ControlSize;
  variant?: "outline" | "soft" | "surface" | "underlined";
  tone?: Parameters<typeof Badge>[0]["tone"];
};
function Chip({ children }: { children: React.ReactNode }) {
  const present = useIsPresent();
  return (
    <span className={s.chip} inert={!present}>
      {children}
    </span>
  );
}
export function TagInput({
  label,
  placeholder,
  name,
  value,
  defaultValue = [],
  onChange,
  max = Infinity,
  disabled,
  readOnly,
  allowDuplicates,
  validate,
  error,
  size = "md",
  variant = "outline",
  tone,
  ref,
}: TagInputProps) {
  const [tags, set, node] = useControl(value, defaultValue, ref),
    [draft, edit] = useState(""),
    [issue, warn] = useState("");
  const id = useId();
  const reduced = useReducedMotion();
  const counts = new Map<string, number>();
  function change(next: string[]) {
    set(next);
    onChange?.(next);
    warn("");
  }
  function commit(text: string) {
    const next = [...tags];
    for (const tag of text
      .split(/[,;\n]+/)
      .map((x) => x.trim())
      .filter(Boolean)) {
      if (!allowDuplicates && next.includes(tag)) continue;
      if (next.length >= max || (validate && !validate(tag))) {
        warn(next.length >= max ? "Tag limit reached." : "Invalid tag.");
        edit(text);
        return;
      }
      next.push(tag);
    }
    change(next);
    edit("");
  }
  function navigate(e: React.KeyboardEvent<HTMLDivElement>) {
    if (readOnly || disabled || e.nativeEvent.isComposing || e.defaultPrevented)
      return;
    const input = node.current;
    if (!input || !tags.length) return;
    if (
      !["ArrowLeft", "ArrowRight", "Backspace", "Escape", "Delete"].includes(
        e.key,
      )
    )
      return;
    // AnimatePresence retains departing buttons briefly. They must never
    // receive focus or be counted as a removal target.
    const buttons = Array.from(
      e.currentTarget.querySelectorAll("button"),
    ).filter((button) => !button.closest("[inert]"));
    const index = buttons.findIndex((button) => button === e.target);
    if (e.target === input) {
      if (
        (e.key === "Backspace" && !draft) ||
        (e.key === "ArrowLeft" &&
          input.selectionStart === 0 &&
          input.selectionEnd === 0 &&
          !e.shiftKey)
      ) {
        e.preventDefault();
        buttons.at(-1)?.focus();
      }
    } else if (index >= 0) {
      if (e.key === "Escape" || e.key === "ArrowRight") {
        e.preventDefault();
        ((e.key === "ArrowRight" && buttons[index + 1]) || input).focus();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        buttons[index - 1]?.focus();
      } else if (e.key === "Backspace" || e.key === "Delete") {
        e.preventDefault();
        if (!e.repeat) buttons[index]?.click();
      }
    }
  }
  return (
    <div
      className={ui.stack}
      data-size={size}
      data-disabled={disabled}
      data-invalid={!!(error || issue)}
    >
      <label htmlFor={id}>{label}</label>
      <div
        className={ui.field + " " + s.field}
        data-variant={variant}
        onKeyDown={navigate}
        onClick={(e) => {
          if (e.target === e.currentTarget) node.current?.focus();
        }}
      >
        <SmoothFace />
        <AnimatePresence initial={false} mode="popLayout">
          {tags.map((tag, i) => {
            const count = counts.get(tag) ?? 0;
            counts.set(tag, count + 1);
            return (
              <motion.span
                className={s.wrap}
                key={JSON.stringify([tag, count])}
                layout={reduced ? false : "position"}
                initial={reduced ? false : { opacity: 0, scale: 0.9, y: 3 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{
                  opacity: 0,
                  scale: reduced ? 1 : 0.9,
                  transition: { duration: reduced ? 0 : 0.11 },
                }}
                transition={
                  reduced
                    ? { duration: 0 }
                    : { ...presets.enter, layout: presets.resize }
                }
              >
                <Chip>
                  <Badge
                    className={s.tag}
                    tone={tone}
                    size={size}
                    disabled={disabled}
                    onRemove={
                      readOnly
                        ? undefined
                        : () => {
                            change(tags.filter((_, k) => k !== i));
                            node.current?.focus();
                          }
                    }
                  >
                    {tag}
                  </Badge>
                </Chip>
              </motion.span>
            );
          })}
        </AnimatePresence>
        {tags.map(
          (tag, i) =>
            name && (
              <input
                type="hidden"
                name={name}
                disabled={disabled}
                value={tag}
                key={i}
              />
            ),
        )}
        <Input
          variant="inset"
          aria-label={label}

          style={{ flexBasis: 80 }}
          placeholder={placeholder ?? (tags.length ? "" : "Add a tag")}
          id={id}
          ref={node}
          disabled={disabled}
          readOnly={readOnly}
          aria-invalid={!!(error || issue)}
          aria-describedby={error || issue ? id + "-error" : undefined}
          value={draft}
          onChange={(e) => {
            edit(e.target.value);
            warn("");
          }}
          onPaste={(e) => {
            const t = e.clipboardData.getData("text");
            if (!readOnly && /[,;\n]/.test(t)) {
              e.preventDefault();
              const { selectionStart, selectionEnd } = e.currentTarget;
              commit(
                draft.slice(0, selectionStart ?? draft.length) +
                  t +
                  draft.slice(selectionEnd ?? draft.length),
              );
            }
          }}
          onKeyDown={(e) => {
            if (readOnly || e.nativeEvent.isComposing) return;
            if (["Enter", ",", ";"].includes(e.key)) {
              e.preventDefault();
              commit(draft);
            }
          }}
        />
      </div>
      <Feedback error={error || issue}>
        {(error || issue) && (
          <span id={id + "-error"} role="alert" className={ui.error}>
            {error || issue}
          </span>
        )}
      </Feedback>
    </div>
  );
}
