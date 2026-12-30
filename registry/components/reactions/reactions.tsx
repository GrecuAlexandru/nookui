"use client";
import {
  useRef,
  useState,
  type ComponentPropsWithRef,
  type ReactNode,
} from "react";
import { motion } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Add01Icon, Cancel01Icon } from "@hugeicons/core-free-icons";
import { Button, type ButtonSize } from "../../primitives/button/button";
import { Tooltip } from "../../primitives/tooltip/tooltip";
import { IconMorph } from "../../primitives/icon-morph/icon-morph";
import { ReactionPicker } from "../../primitives/dropdown-menu/reaction-picker";
import { AnimatedCounter } from "../../primitives/animated-counter/animated-counter";
import { transitionFor, useReducedMotion } from "../../foundation/motion";
import { useControl } from "../../foundation/use-control";
import s from "./reactions.module.css";
export type Reaction = { id: string; count: number; reacted: boolean };
export type ReactionOption = {
  id: string;
  label: string;
  icon: ReactNode;
  disabled?: boolean;
};
export type ReactionsProps = Omit<
  ComponentPropsWithRef<"div">,
  "children" | "onChange" | "defaultValue"
> & {
  label?: string;
  options: readonly ReactionOption[];
  value?: Reaction[];
  defaultValue?: Reaction[];
  onChange?: (
    next: Reaction[],
    change: { id: string; reacted: boolean },
  ) => void;
  size?: ButtonSize;
  showAll?: boolean;
  multiple?: boolean;
  readOnly?: boolean;
  disabled?: boolean;
  showLabels?: boolean;
  addLabel?: string;
};
export function Reactions({
  label = "Reactions",
  options,
  value,
  defaultValue = [],
  onChange,
  size = "md",
  showAll,
  showLabels,
  disabled,
  readOnly,
  multiple = true,
  ref,
  className,
  addLabel = "Add reaction",
  ...props
}: ReactionsProps) {
  const [values, set, node] = useControl<Reaction[], HTMLDivElement>(
    value,
    defaultValue,
    ref,
  );
  const [open, setOpen] = useState(false);
  const reduced = useReducedMotion(),
    trigger = useRef<HTMLButtonElement>(null);
  const counts = options.map(
    (o) =>
      values.find((v) => v.id === o.id) ?? {
        id: o.id,
        count: 0,
        reacted: false,
      },
  );
  function toggle(id: string, fromMenu = false) {
    const next = counts.map((r) => {
      const reacted = r.id === id ? !r.reacted : multiple && r.reacted;
      return {
        ...r,
        reacted,
        count: Math.max(0, r.count + Number(reacted) - Number(r.reacted)),
      };
    });
    const item = next.find((r) => r.id === id)!;
    set(next);
    onChange?.(next, { id, reacted: item.reacted });
    if (!showAll && !fromMenu && item.count === 0) trigger.current?.focus();
  }
  return (
    <div
      {...props}
      role="group"
      data-size={size}
      aria-label={label}
      ref={node}
      className={[s.root, className].join(" ")}
    >
      {options.map((o, i) => {
        const r = counts[i]!;
        if (!showAll && !r.count) return null;
        const content = (
          <>
            <span aria-hidden key={String(r.reacted)} className={s.icon}>
              {o.icon}
            </span>
            {showLabels && o.label}
            <AnimatedCounter
              className={s.count}
              value={r.count}
              animateOnView={false}
              aria-hidden
            />
          </>
        );
        return (
          <motion.div
            key={o.id}
            layout={reduced ? false : "position"}
            transition={transitionFor("indicator", reduced)}
            className={s.cell}
            data-active={r.reacted}
          >
            <Tooltip
              content={o.label}
              disabled={showLabels || disabled || o.disabled}
              delay={160}
              size="sm"
            >
              {readOnly ? (
                <span
                  role="img"
                  tabIndex={showLabels ? undefined : 0}
                  aria-label={o.label + ", " + r.count}
                  className={s.static}
                >
                  {content}
                </span>
              ) : (
                <Button
                  aria-pressed={r.reacted}
                  aria-label={o.label + ", " + r.count}
                  disabled={disabled || o.disabled}
                  size={size}
                  variant={r.reacted ? "primary" : "secondary"}
                  onClick={() => toggle(o.id)}
                >
                  {content}
                </Button>
              )}
            </Tooltip>
          </motion.div>
        );
      })}
      {!readOnly && !showAll && (
        <ReactionPicker
          size={size}
          open={open && !disabled}
          onOpenChange={setOpen}
          label={addLabel}
          options={options.map((o, i) => ({
            ...o,
            checked: counts[i]!.reacted,
          }))}
          onPick={(id) => toggle(id, true)}
        >
          <Button
            aria-label={addLabel}
            className={s.add}
            ref={trigger}
            size={size}
            variant="ghost"
            disabled={disabled}
            iconOnly
          >
            <IconMorph
              active={open}
              size={17}
              icons={[
                <HugeiconsIcon key="add" icon={Add01Icon} />,
                <HugeiconsIcon key="close" icon={Cancel01Icon} />,
              ]}
            />
          </Button>
        </ReactionPicker>
      )}
    </div>
  );
}
