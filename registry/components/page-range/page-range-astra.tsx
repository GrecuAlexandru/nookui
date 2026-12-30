"use client";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowLeft02Icon, ArrowRight02Icon } from "@hugeicons/core-free-icons";
import { IconMorph } from "../../primitives/icon-morph/icon-morph";
import {
  useId,
  useState,
  useRef,
  useLayoutEffect,
  type ComponentPropsWithRef,
  type CSSProperties,
  type MouseEvent,
} from "react";
import { useControl } from "../../foundation/use-control";
import { Button, InsetButton } from "../../primitives/button/button";
import { Input } from "../../primitives/input/input";
import type { ControlSize } from "../../foundation/field";
import { Feedback } from "../../foundation/feedback";
import ui from "../../foundation/surface.module.css";
import "../../foundation/tokens.css";
import { parsePages, contains, toggle } from "./model";
import s from "./page-range.module.css";

export type PageRangeProps = Omit<
  ComponentPropsWithRef<"div">,
  "defaultValue" | "onChange" | "children"
> & {
  count: number;
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  label?: string;
  name?: string;
  disabled?: boolean;
  readOnly?: boolean;
  size?: ControlSize;
};
export function PageRange({
  count,
  value,
  defaultValue = "",
  onChange,
  label = "Pages",
  name,
  disabled,
  readOnly,
  size = "md",
  ref,
  className = "",
  ...props
}: PageRangeProps) {
  const input = useRef<HTMLInputElement>(null);
  const id = useId();
  const [sweep, setSweep] = useState(false);
  const [draft, write] = useState<{
    base: string;
    text: string;
    reveal: boolean;
    limit: number;
  } | null>(null);
  const [offset, show] = useState(0);
  const [raw, set, node] = useControl(value, defaultValue, ref, {
    onReset: () => {
      setSweep(false);
      write(null);
      show(0);
    },
  });
  const limit = Number.isSafeInteger(count) && count > 0 ? count : 0;
  const blocked = disabled || readOnly || !limit;
  const base = parsePages(raw, limit);
  const editing =
    !blocked && draft?.base === raw && draft.limit === limit ? draft : null;
  const text = limit ? (editing?.text ?? (base.error ? raw : base.text)) : "";
  const current = parsePages(text, limit);
  const selected = current.error ? base : current;
  const message =
    current.error && (!editing || editing.reveal) ? current.error : undefined;
  const last = Math.max(0, Math.floor((limit - 1) / 12) * 12),
    first = Math.min(last, offset);
  useLayoutEffect(() => {
    input.current?.setCustomValidity(current.error ?? "");
  }, [current.error]);
  function apply(next: string, bulk = false) {
    if (blocked) return;
    setSweep(bulk);
    write(null);
    if (!base.error && next === base.text) return;
    set(next);
    onChange?.(next);
  }
  // Showing an error between pointer down and release can move the target.
  // Leave the invalid field focused until the chosen action runs.
  function keepTarget(e: MouseEvent<HTMLDivElement>) {
    if (
      e.button === 0 &&
      editing &&
      current.error &&
      e.target instanceof Element &&
      e.target.closest("button")
    )
      e.preventDefault();
  }
  function commit() {
    if (!editing) return;
    if (current.error) write({ ...editing, reveal: true });
    else apply(current.text);
  }
  return (
    <div
      {...props}
      ref={node}
      role="group"
      aria-label={props["aria-label"] ?? label}
      data-size={size}
      className={[ui.stack, s.root, className].join(" ")}
    >
      <div className={s.line}>
        <label htmlFor={id}>{label}</label>
        <span>{limit ? selected.total + " of " + limit : "No pages"}</span>
      </div>
      <Input
        id={id}
        ref={input}
        dir="ltr"
        size={size}
        placeholder={limit ? "1-3, 5, 9" : undefined}
        disabled={disabled || !limit}
        readOnly={readOnly}
        value={text}
        aria-invalid={message ? true : undefined}
        aria-describedby={message ? id + "-error" : undefined}
        autoComplete="off"
        spellCheck={false}
        onInvalid={() => {
          if (editing) write({ ...editing, reveal: true });
        }}
        onChange={(e) => {
          setSweep(false);
          write({
            base: raw,
            limit,
            text: e.currentTarget.value,
            reveal: false,
          });
        }}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.nativeEvent.isComposing || blocked) return;
          if (e.key === "Enter") {
            e.preventDefault();
            commit();
          }
          if (e.key === "Escape" && editing) {
            e.preventDefault();
            e.stopPropagation();
            write(null);
          }
        }}
      />
      <Feedback error={message}>
        {message && (
          <span className={ui.error} role="alert" id={id + "-error"}>
            {message}
          </span>
        )}
      </Feedback>
      {limit > 0 && (
        <div
          className={s.grid}
          onMouseDownCapture={keepTarget}
          data-readonly={readOnly && !disabled}
          dir="ltr"
          data-long={limit > 999}
        >
          {Array.from({ length: Math.min(12, limit - first) }, (_, i) => {
            const page = first + i + 1,
              on = contains(selected, page);
            return (
              <InsetButton
                radius={9}
                key={page}
                style={
                  sweep
                    ? ({ "--delay": i * 19 + "ms" } as CSSProperties)
                    : undefined
                }
                className={s.page}
                disabled={blocked}
                aria-label={"Page " + page}
                aria-pressed={on}
                onClick={() => apply(toggle(selected, page).text)}
              >
                <IconMorph
                  name="file"
                  size={23}
                  active={on}
                  strokeWidth={1.6}
                />
                <span>{page}</span>
              </InsetButton>
            );
          })}
        </div>
      )}
      <div className={s.tools} onMouseDownCapture={keepTarget}>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={blocked}
          onClick={() => apply(limit === 1 ? "1" : "1-" + limit, true)}
        >
          All
        </Button>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          disabled={blocked}
          onClick={() => apply("", true)}
        >
          Clear
        </Button>
        {last > 0 && (
          <div className={s.browse}>
            <Button
              size="sm"
              variant="ghost"
              aria-label="Previous pages"
              iconOnly
              disabled={disabled}
              aria-disabled={!first}
              onClick={() => {
                commit();
                show(Math.max(0, first - 12));
              }}
            >
              <HugeiconsIcon icon={ArrowLeft02Icon} aria-hidden />
            </Button>
            <span aria-live="polite">
              {first + 1}–{Math.min(limit, first + 12)}
            </span>
            <Button
              size="sm"
              variant="ghost"
              aria-label="Next pages"
              iconOnly
              disabled={disabled}
              aria-disabled={first === last}
              onClick={() => {
                commit();
                show(Math.min(last, first + 12));
              }}
            >
              <HugeiconsIcon icon={ArrowRight02Icon} aria-hidden />
            </Button>
          </div>
        )}
      </div>
      {name && (
        <input
          type="hidden"
          name={name}
          value={current.text}
          disabled={disabled || !limit || !!current.error}
        />
      )}
    </div>
  );
}
