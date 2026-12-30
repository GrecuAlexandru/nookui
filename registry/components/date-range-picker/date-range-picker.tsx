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
import { useContext, useState, type ReactNode, type Ref } from "react";
import { Button } from "../../primitives/button/button";
import { MonthGrid, MonthHeader } from "../../primitives/calendar/calendar";
export type DateRangePickerProps = Omit<
  A.DateRangePickerProps<A.DateValue>,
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
export function DateRangePicker({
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
  shouldCloseOnSelect = false,
  placement = "bottom start",
  theme,
  ...props
}: DateRangePickerProps) {
  const [parent, attach] = usePortalTheme();
  return (
    <A.DateRangePicker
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
        range={true}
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
              <RangeDraft
                shortcuts={shortcuts}
                immediate={shouldCloseOnSelect}
              />
            </A.Dialog>
          </div>
        )}
      </A.Popover>
    </A.DateRangePicker>
  );
}

// Keep the calendar's draft local. The context supplies the same bounds,
// keyboard focus and locale as the field without publishing partial changes.
function RangeDraft({
  shortcuts,
  immediate,
}: {
  shortcuts: boolean;
  immediate: boolean | (() => boolean);
}) {
  const picker = useContext(A.DateRangePickerStateContext)!;
  const calendar = A.useSlottedContext(A.RangeCalendarContext);
  type Range = Parameters<typeof picker.setDateRange>[0];
  const [draft, setDraft] = useState<Range | null | undefined>();
  const current = draft === undefined ? calendar?.value : draft;
  function choose(range: Range) {
    if (typeof immediate === "function" ? immediate() : immediate)
      picker.setDateRange(range);
    else setDraft(range);
  }

  return (
    <A.RangeCalendarContext.Provider
      value={{
        ...calendar,
        value: current,
        onChange: choose,
        isInvalid: draft === undefined && calendar?.isInvalid,
      }}
    >
      <A.RangeCalendar>
        {({ state }) => (
          <>
            <MonthHeader />
            <MonthGrid />
            {shortcuts && <DateShortcuts />}
            {immediate !== true && (
              <div className={s.rangeActions}>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => picker.close()}
                >
                  Cancel
                </Button>
                <Button
                  size="sm"
                  disabled={
                    !current ||
                    !!state.anchorDate ||
                    state.isValueInvalid ||
                    state.isDisabled ||
                    state.isReadOnly
                  }
                  onClick={() => {
                    if (current) picker.setDateRange(current);
                  }}
                >
                  Apply
                </Button>
              </div>
            )}
          </>
        )}
      </A.RangeCalendar>
    </A.RangeCalendarContext.Provider>
  );
}
