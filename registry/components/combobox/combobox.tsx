"use client";
import "../../foundation/tokens.css";
import { Select, type SelectProps } from "../../primitives/select/select";
export type ComboboxProps = Omit<
  Extract<SelectProps, { multiple?: false }>,
  "multiple" | "searchable"
>;
export function Combobox(props: ComboboxProps) {
  return <Select clearable searchable {...props} multiple={false} />;
}
