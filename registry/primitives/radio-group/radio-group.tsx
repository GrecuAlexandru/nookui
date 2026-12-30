"use client";
import { Feedback } from "../../foundation/feedback";
import {
  useId,
  useRef,
  useLayoutEffect,
  type ComponentPropsWithRef,
  type ReactNode,
} from "react";
import { Choice, type ChoiceProps } from "../../foundation/choice";
import s from "./radio-group.module.css";
// Both circles paint in one coordinate system. The fill rolls in from the
// previous option and the dot follows, staying inside the selected control.
function enter(input: HTMLInputElement, from?: HTMLInputElement | null) {
  const box = input.nextElementSibling;
  if (
    !box ||
    !box.animate ||
    matchMedia("(prefers-reduced-motion: reduce)").matches
  )
    return;
  // A second arrow press can arrive before the first landing finishes.
  for (const element of [from?.nextElementSibling, box]) {
    for (const animation of element?.getAnimations({ subtree: true }) ?? []) {
      if (animation.id === "nook-radio") animation.cancel();
    }
  }
  const to = box.getBoundingClientRect();
  const start = from?.getBoundingClientRect();
  const angle = start
    ? Math.atan2(
        start.y + start.height / 2 - to.y - to.height / 2,
        start.x + start.width / 2 - to.x - to.width / 2,
      )
    : -Math.PI / 2;
  const frame = (distance: number, x: number, y: number) =>
    `rotate(${angle}rad) translateX(${distance}px) scale(${x}, ${y}) rotate(${-angle}rad)`;

  box
    .querySelector("circle[data-fill]")
    ?.animate(
      [{ transform: frame(7, 0.2, 0.35) }, { transform: frame(0, 1, 1) }],
      { id: "nook-radio", duration: 175, easing: "cubic-bezier(.15,.72,.2,1)" },
    );
  box.querySelector("circle[data-mark]")?.animate(
    [
      { transform: frame(6, 0.32, 0.32), opacity: 0, offset: 0 },
      { transform: frame(2, 1.22, 0.76), opacity: 1, offset: 0.31 },
      { transform: frame(-0.9, 0.84, 1.12), offset: 0.56 },
      { transform: frame(0.2, 1.035, 0.97), offset: 0.8 },
      { transform: frame(0, 1, 1), opacity: 1 },
    ],
    { id: "nook-radio", duration: 280, easing: "cubic-bezier(.22,.46,.36,1)" },
  );
}

export function Radio({ onChange, ...props }: ChoiceProps) {
  return (
    <RadioControl
      {...props}
      onChange={(event) => {
        enter(event.currentTarget);
        onChange?.(event);
      }}
    />
  );
}

function RadioControl(props: ChoiceProps) {
  return (
    <Choice {...props} kind="radio">
      <span aria-hidden className={s.dot}>
        <svg viewBox="0 0 18 18" focusable="false">
          <circle className={s.base} cx="9" cy="9" r="8.5" />
          <circle data-fill="" className={s.fill} cx="9" cy="9" r="8.5" />
          <circle data-mark="" className={s.mark} cx="9" cy="9" r="4" />
        </svg>
      </span>
    </Choice>
  );
}

export type RadioOption = {
  value: string;
  label: ReactNode;
  description?: ReactNode;
  disabled?: boolean;
  icon?: ReactNode;
};
export type RadioGroupProps = Omit<
  ComponentPropsWithRef<"fieldset">,
  "onChange" | "defaultValue" | "children"
> &
  Pick<ChoiceProps, "size" | "placement" | "error" | "description"> & {
    options: readonly RadioOption[];
    value?: string;
    defaultValue?: string;
    onChange?: (value: string) => void;
    required?: boolean;
    label?: ReactNode;
    orientation?: "horizontal" | "vertical";
    variant?: ChoiceProps["variant"] | "tile";
  };
export function RadioGroup({
  name,
  label,
  options,
  value,
  defaultValue,
  onChange,
  required,
  size,
  placement,
  error,
  description,
  orientation = "vertical",
  variant = "plain",
  className,
  "aria-describedby": describedBy,
  ...props
}: RadioGroupProps) {
  const id = useId();
  const group = name || id;
  const list = useRef<HTMLDivElement>(null);
  const previous = useRef<HTMLInputElement | null | undefined>(undefined);
  useLayoutEffect(() => {
    const selected =
      list.current?.querySelector<HTMLInputElement>("input:checked") ?? null;
    if (
      value !== undefined &&
      selected &&
      previous.current !== undefined &&
      selected !== previous.current
    ) {
      enter(selected, previous.current);
    }
    previous.current = selected;
  }, [value, options]);

  useLayoutEffect(() => {
    const form = list.current?.querySelector("input")?.form;
    const reset = () =>
      queueMicrotask(() => {
        previous.current =
          list.current?.querySelector<HTMLInputElement>("input:checked") ??
          null;
      });
    form?.addEventListener("reset", reset);
    return () => form?.removeEventListener("reset", reset);
  }, [props.form]);

  const invalid = error ? true : props["aria-invalid"];
  return (
    <fieldset
      {...props}
      className={[s.root, className].filter(Boolean).join(" ")}
      aria-invalid={invalid}
      aria-describedby={
        [describedBy, error || description ? id + "-hint" : null]
          .filter(Boolean)
          .join(" ") || undefined
      }
    >
      {label && <legend>{label}</legend>}
      <div ref={list} className={s.options} data-direction={orientation}>
        {options.map((option) => (
          <RadioControl
            key={option.value}
            name={group}
            form={props.form}
            label={
              <span className={s.label}>
                {option.icon}
                {option.label}
              </span>
            }
            description={option.description}
            value={option.value}
            disabled={option.disabled}
            required={required}
            checked={value === undefined ? undefined : value === option.value}
            defaultChecked={
              value === undefined ? defaultValue === option.value : undefined
            }
            onChange={(event) => {
              if (value === undefined) {
                enter(event.currentTarget, previous.current);
                previous.current = event.currentTarget;
              }
              onChange?.(option.value);
            }}
            size={size}
            placement={placement}
            aria-invalid={invalid}
            variant={variant === "tile" ? "card" : variant}
            rootClassName={variant === "tile" ? s.tile : undefined}
          />
        ))}
      </div>
      <Feedback gap={0} error={error}>
        {(error || description) && (
          <span
            className={s.hint}
            id={id + "-hint"}
            role={error ? "alert" : undefined}
          >
            {error || description}
          </span>
        )}
      </Feedback>
    </fieldset>
  );
}
