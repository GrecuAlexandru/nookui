export const fieldVariants = [
  "outline",
  "surface",
  "soft",
  "classic",
  "filled",
  "ghost",
  "underlined",
  "borderless",
] as const;
export type FieldVariant = (typeof fieldVariants)[number];
export type ControlSize = "sm" | "md" | "lg";

// A key can reach the last focused day or time before the browser applies
// inert to an exiting popover. Catch it before the collection handles it.
function stopExitKey(event: React.KeyboardEvent) {
  event.preventDefault();
  event.stopPropagation();
}
export const exitingPicker = {
  inert: true,
  onKeyDownCapture: stopExitKey,
  onKeyUpCapture: stopExitKey,
};
