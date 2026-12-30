import type { ComponentPropsWithRef, ReactNode } from "react";
import "../../foundation/tokens.css";
import { SmoothFace } from "../../foundation/smooth-face";
import type { ControlSize } from "../../foundation/field";
import ui from "../../foundation/surface.module.css";
import s from "./description-list.module.css";
export type DescriptionItem = {
  id: string;
  term: ReactNode;
  value: ReactNode;
  icon?: ReactNode;
  description?: ReactNode;
};
export type DescriptionListProps = Omit<
  ComponentPropsWithRef<"dl">,
  "children"
> & {
  items: readonly DescriptionItem[];
  size?: ControlSize;
  orientation?: "auto" | "vertical" | "horizontal";
  variant?: "plain" | "outline" | "soft";
  align?: "start" | "end";
  divided?: boolean;
  columns?: 1 | 2 | 3;
  fallback?: ReactNode;
};
export function DescriptionList({
  items,
  size = "md",
  orientation = "auto",
  variant = "plain",
  align = "start",
  divided = false,
  columns = 1,
  fallback = "—",
  className,
  ...props
}: DescriptionListProps) {
  return (
    <div
      className={ui.box + " " + s.box}
      data-size={size}
      data-variant={variant}
    >
      {variant !== "plain" && <SmoothFace />}
      <dl
        {...props}
        className={[s.list, className].filter(Boolean).join(" ")}
        data-orientation={orientation}
        data-align={align}
        data-divided={divided}
        data-columns={columns}
      >
        {items.map(({ id, term, value, icon, description }) => (
          <div key={id} className={s.pair}>
            <dt>
              {icon}
              {term}
            </dt>
            <dd>
              {value ?? fallback}
              {description && <small>{description}</small>}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
