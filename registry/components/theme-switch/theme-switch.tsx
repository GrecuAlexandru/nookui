"use client";
import { Button, type ButtonProps } from "../../primitives/button/button";
import { IconMorph } from "../../primitives/icon-morph/icon-morph";
import { useControl } from "../../foundation/use-control";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ContrastIcon,
  MoonStarIcon,
  SunriseIcon,
  MoonsetIcon,
} from "@hugeicons/core-free-icons";
import s from "./theme-switch.module.css";
type Theme = "light" | "dark";
export type ThemeSwitchProps = Omit<
  ButtonProps,
  "children" | "value" | "defaultValue" | "onChange"
> & {
  value?: Theme;
  defaultValue?: Theme;
  onChange?: (theme: Theme) => void;
  effect?: "eclipse" | "rise" | "rotate" | "split";
  label?: string;
};
export function ThemeSwitch({
  value,
  defaultValue = "light",
  onChange,
  effect = "eclipse",
  ref,
  iconOnly = true,
  label = "Switch theme",
  variant = "secondary",
  onClick,
  ...props
}: ThemeSwitchProps) {
  const [theme, set, node] = useControl<Theme, HTMLButtonElement>(
    value,
    defaultValue,
    ref,
  );
  const dark = theme === "dark";
  return (
    <Button
      aria-label={label}
      {...props}
      iconOnly={iconOnly}
      variant={variant}
      ref={node}
      aria-pressed={dark}
      onClick={(e) => {
        onClick?.(e);
        if (e.defaultPrevented) return;
        const next = dark ? "light" : "dark";
        set(next);
        onChange?.(next);
      }}
    >
      <IconMorph
        name="theme"
        active={dark}
        className={s.sky}
        data-effect={effect}
        size="button"
        icons={
          effect === "rise"
            ? [
                <HugeiconsIcon icon={SunriseIcon} strokeWidth={1.75} />,
                <HugeiconsIcon icon={MoonsetIcon} strokeWidth={1.75} />,
              ]
            : effect === "split"
              ? [
                  <HugeiconsIcon icon={ContrastIcon} strokeWidth={1.75} />,
                  <HugeiconsIcon icon={MoonStarIcon} strokeWidth={1.75} />,
                ]
              : undefined
        }
      />
      {!iconOnly && label}
    </Button>
  );
}
