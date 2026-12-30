"use client";
import { ButtonBase } from "../../primitives/button/button";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowRight02Icon } from "@hugeicons/core-free-icons";
import { useId, type ComponentPropsWithRef } from "react";
import { useControl } from "../../foundation/use-control";
import { SmoothFace } from "../../foundation/smooth-face";
import type { ControlSize } from "../../foundation/field";
import clip from "../../foundation/smooth.module.css";
import ui from "../../foundation/surface.module.css";
import "../../foundation/tokens.css";
import { type Priority, normalize, step } from "./model";
import s from "./priority-matrix.module.css";
export type { Priority } from "./model";
export type PriorityMatrixProps = Omit<
  ComponentPropsWithRef<"div">,
  "defaultValue" | "onChange" | "children"
> & {
  value?: Priority;
  defaultValue?: Priority;
  onChange?: (value: Priority) => void;
  name?: string;
  label?: string;
  size?: ControlSize;
  disabled?: boolean;
  readOnly?: boolean;
};
const middle = { impact: 3, effort: 3 };
const scores = [1, 2, 3, 4, 5];
export function PriorityMatrix({
  value,
  defaultValue = middle,
  onChange,
  name,
  label = "Priority matrix",
  size = "md",
  disabled,
  readOnly,
  ref,
  className = "",
  ...props
}: PriorityMatrixProps) {
  const [raw, set, node] = useControl(value, defaultValue, ref);
  const current = normalize(raw);
  const hint = useId();
  function choose(next: Priority) {
    if (
      disabled ||
      readOnly ||
      (next.impact === current.impact && next.effort === current.effort)
    )
      return;
    set(next);
    onChange?.(next);
  }
  function tick(n: number, score: number) {
    return (
      <span key={n} className={s.tick} data-active={n === score}>
        {n}
      </span>
    );
  }
  return (
    <div
      {...props}
      ref={node}
      className={[ui.stack, s.root, className].join(" ")}
      data-size={size}
      role="radiogroup"
      aria-label={props["aria-label"] ?? label}
      aria-describedby={props["aria-describedby"] ?? hint}
      aria-readonly={readOnly}
      aria-disabled={disabled}
    >
      <div className={s.heading}>
        <strong>{label}</strong>
        <span>
          Impact {current.impact} · Effort {current.effort}
        </span>
      </div>
      <div className={s.chart} dir="ltr">
        <div className={s.vertical} aria-hidden>
          Impact <HugeiconsIcon icon={ArrowRight02Icon} size={14} aria-hidden />
        </div>
        <div className={s.rows} aria-hidden>
          {scores.map((n) => tick(6 - n, current.impact))}
        </div>
        <div className={s.plot}>
          <SmoothFace radius={12} />
          <div aria-hidden className={s.guides + " " + clip.clip}>
            <div
              aria-hidden
              className={s.row}
              style={{
                transform: "translateY(" + (5 - current.impact) * 100 + "%)",
              }}
            />
            <div
              aria-hidden
              className={s.column}
              style={{
                transform: "translateX(" + (current.effort - 1) * 100 + "%)",
              }}
            />
          </div>
          {scores.flatMap((r) =>
            scores.map((effort) => {
              const impact = 6 - r,
                checked =
                  impact === current.impact && effort === current.effort;
              return (
                <ButtonBase
                  key={impact + "-" + effort}
                  className={s.cell}
                  role="radio"
                  aria-label={"Impact " + impact + ", effort " + effort}
                  aria-checked={checked}
                  disabled={disabled}
                  tabIndex={checked ? 0 : -1}
                  onClick={() => choose({ impact, effort })}
                  onKeyDown={(e) => {
                    if (
                      e.altKey ||
                      e.ctrlKey ||
                      e.metaKey ||
                      disabled ||
                      readOnly
                    )
                      return;
                    const next = step({ impact, effort }, e.key);
                    if (!next) return;
                    e.preventDefault();
                    node.current
                      ?.querySelectorAll<HTMLButtonElement>('[role="radio"]')
                      .item((5 - next.impact) * 5 + next.effort - 1)
                      ?.focus();
                    choose(next);
                  }}
                >
                  <span />
                </ButtonBase>
              );
            }),
          )}
        </div>
        <div className={s.columns} aria-hidden>
          {scores.map((n) => tick(n, current.effort))}
        </div>
        <div className={s.horizontal} aria-hidden>
          Effort <HugeiconsIcon icon={ArrowRight02Icon} size={14} aria-hidden />
        </div>
      </div>
      <span id={hint} className={s.hint}>
        Higher impact is above. More effort is to the right.
      </span>
      {name && (
        <>
          <input
            type="hidden"
            name={name + ".impact"}
            value={current.impact}
            disabled={disabled}
          />
          <input
            type="hidden"
            name={name + ".effort"}
            value={current.effort}
            disabled={disabled}
          />
        </>
      )}
    </div>
  );
}
