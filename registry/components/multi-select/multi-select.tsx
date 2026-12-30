"use client";
import "../../foundation/tokens.css";
import { Select, type SelectProps } from "../../primitives/select/select";
export type MultiSelectProps = Omit<
  Extract<SelectProps, { multiple: true }>,
  "multiple"
>;
export function MultiSelect(props: MultiSelectProps) {
  return <Select clearable searchable {...props} multiple={true} />;
}
