"use client";
import "../../foundation/tokens.css";
import { Dialog, type DialogProps } from "../../primitives/dialog/dialog";
export { DialogClose as DrawerClose } from "../../primitives/dialog/dialog";
export type DrawerProps = Omit<DialogProps, "side" | "flush"> & {
  variant?: "inset" | "flush";
  side?: "left" | "right" | "top" | "bottom";
};
export function Drawer({
  side = "right",
  variant = "inset",
  ...props
}: DrawerProps) {
  return <Dialog {...props} side={side} flush={variant === "flush"} />;
}
