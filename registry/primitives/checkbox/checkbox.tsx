"use client";
import { useLayoutEffect, useRef, useImperativeHandle } from "react";
import { Choice, type ChoiceProps } from "../../foundation/choice";
import { CheckMark, type CheckMarkProps } from "../../foundation/check-mark";
export type CheckboxProps = ChoiceProps & CheckMarkProps;
export function Checkbox({
  indeterminate = false,
  indicator,
  shape = "rounded",
  ref,
  onChange,
  ...props
}: CheckboxProps) {
  const node = useRef<HTMLInputElement>(null);
  useImperativeHandle(ref, () => node.current!, []);
  useLayoutEffect(() => {
    if (node.current) node.current.indeterminate = indeterminate;
  }, [indeterminate]);
  return (
    <Choice
      {...props}
      kind="checkbox"
      ref={node}
      onChange={(event) => {
        if (indeterminate) event.currentTarget.indeterminate = true;
        onChange?.(event);
      }}
    >
      <CheckMark
        indeterminate={indeterminate}
        indicator={indicator}
        shape={shape}
      />
    </Choice>
  );
}
