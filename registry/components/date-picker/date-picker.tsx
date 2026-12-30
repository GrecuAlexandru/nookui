"use client";
import { Feedback } from "../../foundation/feedback";
import "../../foundation/tokens.css";
import s from "../../foundation/date-field.module.css";
import { PickerField, DateShortcuts } from "../../primitives/calendar/picker";
import { SmoothFace } from "../../foundation/smooth-face";
import { usePortalTheme } from "../../foundation/use-control";
import { exitingPicker, type ControlSize } from "../../foundation/field";
import ui from "../../foundation/surface.module.css";
import overlay from "../../foundation/overlay.module.css";
import * as A from "react-aria-components";
import type { ReactNode, Ref } from "react";
import { MonthGrid, MonthHeader } from "../../primitives/calendar/calendar";
export type DatePickerProps = Omit<
  A.DatePickerProps<A.DateValue>,
  | "children"
  | "isDisabled"
  | "isReadOnly"
  | "isRequired"
  | "isInvalid"
  | "className"
> & {
  ref?: Ref<HTMLDivElement>;
  className?: string;
  size?: ControlSize;
  label: string;
  error?: ReactNode;
  description?: ReactNode;
  disabled?: boolean;
  required?: boolean;
  readOnly?: boolean;
  variant?: "outline" | "soft" | "ghost" | "surface" | "underlined";
  placeholder?: string;
  shortcuts?: boolean;
  placement?: A.PopoverProps["placement"];
  theme?: "dark" | "light";
};
export function DatePicker({
  size = "md",
  className,
  label,
  variant = "outline",
  error,
  description,
  required,
  disabled,
  readOnly,
  placeholder,
  shortcuts = true,
  placement = "bottom start",
  theme,
  ...props
}: DatePickerProps) {
  const [parent, attach] = usePortalTheme();
  return (
    <A.DatePicker
      {...props}
      isRequired={required}
      isInvalid={!!error}
      isDisabled={disabled}
      isReadOnly={readOnly}
      data-size={size}
      className={[ui.stack, className].filter(Boolean).join(" ")}
    >
      <A.Label>
        <span ref={attach}>{label}</span>
      </A.Label>
      <PickerField
        range={false}
        variant={variant}
        placeholder={placeholder}
        readOnly={readOnly}
      />
      <Feedback error={error}>
        {error ? (
          <A.FieldError className={ui.error}>
            <span role="alert">{error}</span>
          </A.FieldError>
        ) : (
          description && (
            <A.Text slot="description" className={ui.hint}>
              {description}
            </A.Text>
          )
        )}
      </Feedback>
      <A.Popover
        data-nook-scroll=""
        placement={placement}
        offset={6}
        data-nook-theme={theme ?? parent}
        className={overlay.panel + " " + s.popup}
      >
        {({ isExiting }) => (
          <div {...(isExiting ? exitingPicker : {})}>
            <SmoothFace radius={15} />
            <A.Dialog className={ui.stack} data-size={size}>
              <A.Calendar>
                <MonthHeader />
                <MonthGrid />
                {shortcuts && <DateShortcuts />}
              </A.Calendar>
            </A.Dialog>
          </div>
        )}
      </A.Popover>
    </A.DatePicker>
  );
}
