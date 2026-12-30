"use client";
import { Textarea } from "../../primitives/textarea/textarea";
import { useControl } from "../../foundation/use-control";
import { SmoothFace } from "../../foundation/smooth-face";
import ui from "../../foundation/surface.module.css";
import s from "../../foundation/editing.module.css";
import type { ControlSize } from "../../foundation/field";
import "../../foundation/tokens.css";
import { FormField, fieldProps } from "../../primitives/form-field/form-field";
import { Button } from "../../primitives/button/button";
import {
  useLayoutEffect,
  useRef,
  useState,
  type ComponentPropsWithRef,
  type ReactNode,
} from "react";
import { Avatar } from "../../primitives/avatar/avatar";
import {
  useSuggestions,
  Suggestions,
  filterSuggestions,
} from "../../foundation/suggestions";
import m from "./mention-input.module.css";
export type MentionEntity = {
  id: string;
  name: string;
  avatar?: string;
  role?: string;
  description?: string;
  members?: number;
};
export type Mention = {
  kind: "person" | "channel";
  id: string;
  label: string;
  start: number;
  end: number;
};
export type MentionValue = { text: string; mentions: Mention[] };
// Only paint the backgrounds here. Native text, selection and the caret stay
// in the textarea, including during composition and when forced colors apply.
function highlights({ text, mentions }: MentionValue, trigger: number) {
  function segment(start: number, end: number) {
    if (trigger < start || trigger >= end) return text.slice(start, end);
    return (
      <span key="active">
        {text.slice(start, trigger)}
        <span data-trigger="">{text[trigger]}</span>
        {text.slice(trigger + 1, end)}
      </span>
    );
  }
  const parts: ReactNode[] = [];
  let end = 0;
  for (const token of mentions) {
    if (token.start < end || token.end > text.length) continue;
    parts.push(
      segment(end, token.start),
      <mark key={token.start} data-kind={token.kind}>
        {text.slice(token.start, token.end)}
      </mark>,
    );
    end = token.end;
  }
  // Match the native empty line after a trailing newline.
  parts.push(segment(end, text.length), "\u200b");
  return parts;
}
export type MentionInputProps = Omit<
  ComponentPropsWithRef<"textarea">,
  "value" | "defaultValue" | "onChange" | "onSubmit" | "children"
> & {
  label: string;
  value?: MentionValue;
  defaultValue?: MentionValue;
  onChange?: (v: MentionValue) => void;
  people?: readonly MentionEntity[];
  channels?: readonly MentionEntity[];
  onMentionAdd?: (mention: Mention) => void;
  onSubmit?: (value: MentionValue) => void;
  submitOnEnter?: boolean;
  maxSuggestions?: number;
  placement?: "auto" | "top" | "bottom";
  minRows?: number;
  maxRows?: number;
  size?: ControlSize;
  error?: ReactNode;
  description?: ReactNode;
  loading?: boolean;
  showTools?: boolean;
  variant?: "outline" | "soft" | "surface";
};
export function MentionInput({
  label,
  value,
  defaultValue = { text: "", mentions: [] },
  onChange,
  people = [],
  channels = [],
  onMentionAdd,
  onSubmit,
  submitOnEnter,
  maxSuggestions = 6,
  placement = "auto",
  minRows = 2,
  maxRows = 6,
  size = "md",
  error,
  description,
  loading,
  showTools = true,
  variant,
  ref,
  id,
  className,
  onKeyDown,
  onBlur,
  onSelect,
  onScroll,
  ...props
}: MentionInputProps) {
  const [v, set, input] = useControl<MentionValue, HTMLTextAreaElement>(
    value,
    defaultValue,
    ref,
    {
      form: props.form,
      onReset: () => {
        move(-1);
        close(false);
      },
    },
  );
  const [caret, move] = useState(-1),
    [dismiss, close] = useState(false);
  const mirror = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const match =
      caret >= 0 &&
      !dismiss &&
      !props.disabled &&
      !props.readOnly &&
      !v.mentions.some((token) => caret > token.start && caret <= token.end)
        ? /(?:^|\s)([@#])([^\s@#]*)$/.exec(v.text.slice(0, caret))
        : null,
    person = match?.[1] === "@",
    start = caret - (match?.[2]?.length ?? 0) - 1;
  function update(text: string, next: number, mention?: Mention) {
    let left = 0,
      tail = 0;
    while (
      left < Math.min(v.text.length, text.length, next) &&
      v.text[left] === text[left]
    )
      left++;
    while (
      tail < Math.min(v.text.length, text.length) - left &&
      v.text.at(-tail - 1) === text.at(-tail - 1)
    )
      tail++;
    const shift = text.length - v.text.length;
    const mentions = v.mentions.flatMap((a) =>
      a.end <= left
        ? [a]
        : a.start >= v.text.length - tail
          ? [{ ...a, start: a.start + shift, end: a.end + shift }]
          : [],
    );
    if (mention) mentions.push(mention);
    const result = {
      text,
      mentions: mentions.sort((a, b) => a.start - b.start),
    };
    set(result);
    onChange?.(result);
    move(next);
    close(false);
  }
  function insert(text: string, from: number, to: number, mention?: Mention) {
    const end = from + text.length,
      whole = v.text.slice(0, from) + text + v.text.slice(to);
    if (props.maxLength != null && whole.length > props.maxLength) return;
    update(whole, end, mention);
    if (mention) onMentionAdd?.(mention);
    requestAnimationFrame(() => {
      input.current?.focus();
      input.current?.setSelectionRange(end, end);
    });
  }
  const capacity =
    props.maxLength == null
      ? Infinity
      : props.maxLength - v.text.length + caret - start;
  const choices = (!match || loading ? [] : person ? people : channels).map(
    (o) => ({
      value: o.id,
      label: o.name,
      disabled: o.name.length + 1 > capacity,
      meta:
        o.role ??
        o.description ??
        (o.members != null ? o.members + " members" : undefined),
      icon: person ? (
        <Avatar name={o.name} src={o.avatar} size={22} />
      ) : (
        <span aria-hidden>#</span>
      ),
    }),
  );
  const menu = useSuggestions(
    loading
      ? []
      : filterSuggestions(choices, match?.[2] ?? "").slice(0, maxSuggestions),
    (o) => {
      const text = (person ? "@" : "#") + o.label;
      const gap =
        text.length < capacity && !/\s/.test(v.text[caret] ?? "") ? " " : "";
      insert(text + gap, start, caret, {
        kind: person ? "person" : "channel",
        id: o.value,
        label: o.label,
        start,
        end: start + text.length,
      });
    },
  );
  const anchor = match ? start : -1;
  const paint = v.mentions.length > 0 || anchor >= 0;
  useLayoutEffect(() => {
    const area = input.current,
      layer = mirror.current;
    if (!area || !layer) return;
    const popup = panel.current;
    const trigger = layer.querySelector<HTMLElement>("[data-trigger]");
    function position() {
      if (!area || !layer) return;
      // Use the live textarea's content width so wrapped triggers and
      // vertical scrollbars share the exact same line breaks.
      layer.style.width = area.clientWidth + "px";
      layer.scrollTop = area.scrollTop;
      layer.scrollLeft = area.scrollLeft;
      if (!popup || !trigger || !popup.parentElement) return;
      const mark = trigger.getBoundingClientRect();
      const bounds = popup.parentElement.getBoundingClientRect();
      const editor = area.getBoundingClientRect();
      const bottom = Math.min(mark.bottom, editor.bottom);
      const top = Math.max(mark.top, editor.top);
      const below = window.innerHeight - bottom;
      const content =
        popup.querySelector('[role="listbox"]')?.scrollHeight ??
        popup.scrollHeight;
      const above =
        placement === "top" ||
        (placement === "auto" &&
          below < Math.min(content, 196) + 12 &&
          top > below);
      const left =
        getComputedStyle(area).direction === "rtl"
          ? mark.right - popup.offsetWidth
          : mark.left;
      const x = Math.max(
        0,
        Math.min(bounds.width - popup.offsetWidth, left - bounds.left),
      );
      popup.dataset.top = String(above);
      popup.style.left = x + "px";
      popup.style.top = (above ? top - 5 : bottom + 5) - bounds.top + "px";
      popup.style.setProperty(
        "--room",
        Math.max(48, (above ? top : below) - 14) + "px",
      );
      popup.style.visibility =
        mark.bottom < editor.top || mark.top > editor.bottom ? "hidden" : "";
    }
    position();
    const observer = new ResizeObserver(position);
    observer.observe(area);
    if (popup) {
      observer.observe(popup);
      window.addEventListener("scroll", position, true);
      window.addEventListener("resize", position);
    }
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", position, true);
      window.removeEventListener("resize", position);
    };
  }, [input, paint, anchor, v.text, placement]);
  return (
    <FormField
      id={id}
      label={label}
      size={size}
      description={description}
      error={error}
      required={props.required}
      count={props.maxLength != null ? v.text.length : undefined}
      maxLength={props.maxLength}
    >
      {(control) => (
        <div className={s.area}>
          <div
            className={[ui.field, m.field].join(" ")}
            data-variant={variant}
            data-disabled={props.disabled}
          >
            <SmoothFace />
            <div className={m.editor}>
              {paint && (
                <div
                  aria-hidden
                  ref={mirror}
                  className={m.tokens}
                  dir={props.dir}
                  data-wrap={props.wrap}
                >
                  {highlights(v, anchor)}
                </div>
              )}
              <Textarea
                variant="inset"
                resize="none"

                {...props}
                {...fieldProps(control, props)}
                ref={input}
                rows={props.rows ?? minRows}
                style={{
                  minHeight: minRows + "lh",
                  maxHeight: maxRows + "lh",
                  ...props.style,
                }}
                className={[m.input, className].join(" ")}
                value={v.text}
                aria-autocomplete="list"
                {...(match ? menu.attrs : {})}
                onChange={(e) =>
                  update(e.target.value, e.target.selectionStart)
                }
                onScroll={(e) => {
                  if (mirror.current) {
                    mirror.current.scrollTop = e.currentTarget.scrollTop;
                    mirror.current.scrollLeft = e.currentTarget.scrollLeft;
                  }
                  onScroll?.(e);
                }}
                onSelect={(e) => {
                  onSelect?.(e);
                  move(e.currentTarget.selectionStart);
                }}
                onBlur={(e) => {
                  move(-1);
                  onBlur?.(e);
                }}
                onKeyDown={(e) => {
                  onKeyDown?.(e);
                  if (
                    e.defaultPrevented ||
                    e.nativeEvent.isComposing ||
                    props.readOnly
                  )
                    return;
                  if (match && (e.key === "Escape" || menu.index >= 0)) {
                    if (e.key === "Escape") {
                      e.preventDefault();
                      e.stopPropagation();
                      close(true);
                    } else if (
                      e.key === "Tab" &&
                      menu.index >= 0 &&
                      !e.shiftKey
                    ) {
                      e.preventDefault();
                      menu.onPick(menu.items[menu.index]!);
                    } else menu.key(e);
                    return;
                  }
                  if (
                    e.key === "Enter" &&
                    !e.shiftKey &&
                    (submitOnEnter || e.ctrlKey || e.metaKey) &&
                    onSubmit
                  ) {
                    e.preventDefault();
                    onSubmit(v);
                  }
                  if (
                    (e.key === "Backspace" || e.key === "Delete") &&
                    e.currentTarget.selectionStart ===
                      e.currentTarget.selectionEnd
                  ) {
                    const token = v.mentions.find(
                      (t) =>
                        (e.key === "Backspace" ? t.end : t.start) ===
                        e.currentTarget.selectionStart,
                    );
                    if (token) {
                      e.preventDefault();
                      insert("", token.start, token.end);
                    }
                  }
                }}
              />
            </div>
            {showTools && (
              <div className={s.buttons}>
                {["@", "#"].map((char, i) =>
                  (i ? channels : people).length || loading ? (
                    <Button
                      key={char}
                      size="sm"
                      variant="ghost"
                      aria-label={i ? "Mention channel" : "Mention person"}
                      disabled={props.disabled || props.readOnly}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => {
                        const at = input.current!.selectionStart;
                        insert(
                          (at && !/\s/.test(v.text[at - 1]!) ? " " : "") + char,
                          at,
                          input.current!.selectionEnd,
                        );
                      }}
                    >
                      {char}
                    </Button>
                  ) : null,
                )}
                {v.mentions.length > 0 && (
                  <span className={s.count}>{v.mentions.length} tagged</span>
                )}
              </div>
            )}
          </div>
          {match && (
            <div ref={panel} className={[s.surface, m.list].join(" ")}>
              <SmoothFace />
              <Suggestions
                menu={menu}
                label={person ? "People" : "Channels"}
                loading={loading}
                maxHeight="min(196px, var(--room, 196px))"
              />
            </div>
          )}
        </div>
      )}
    </FormField>
  );
}
