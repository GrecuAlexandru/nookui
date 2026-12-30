"use client";
import s from "./avatar.module.css";

import "../../foundation/tokens.css";
import { useState, type ComponentPropsWithRef, type ReactNode } from "react";
import { smoothPath } from "../../foundation/smooth";
import { SmoothFace } from "../../foundation/smooth-face";
export type AvatarProps = Omit<ComponentPropsWithRef<"span">, "children"> & {
  name: string;
  src?: string;
  fallback?: ReactNode;
  size?: "xs" | "sm" | "md" | "lg" | "xl" | number;
  shape?: "circle" | "rounded" | "square";
  status?: "online" | "away" | "busy" | "offline";
  ring?: boolean;
  imageProps?: Omit<ComponentPropsWithRef<"img">, "alt" | "src">;
};
export function Avatar({
  name,
  src,
  fallback,
  size = "md",
  shape = "circle",
  status,
  ring,
  imageProps,
  className,
  style,
  ...props
}: AvatarProps) {
  const [failed, setFailed] = useState<string>();
  const words = name.trim().split(/\s+/);
  const initials = [words[0], words.length > 1 ? words.at(-1) : ""]
    .map((x) => Array.from(x ?? "")[0])
    .join("")
    .toUpperCase();
  const d =
    typeof size === "number"
      ? size
      : { xs: 24, sm: 28, md: 36, lg: 48, xl: 72 }[size];
  return (
    <span
      role="img"
      aria-label={status ? name + ", " + status : name}
      {...props}
      className={[s.avatar, className].filter(Boolean).join(" ")}
      data-shape={shape}
      data-ring={ring}
      style={{ width: d, height: d, fontSize: d * 0.36, ...style }}
    >
      {shape !== "circle" && (
        <SmoothFace radius={shape === "square" ? 3 : "scaled"} />
      )}
      <span
        className={s.content}
        aria-hidden
        style={
          shape === "circle"
            ? undefined
            : {
                borderRadius: 0,
                clipPath:
                  'path("' +
                  smoothPath(d, d, shape === "square" ? 3 : "scaled") +
                  '")',
              }
        }
      >
        {fallback ?? (initials || "?")}
        {src && src !== failed && (
          // Registry items must work outside Next.js and accept arbitrary image URLs.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={src}
            {...imageProps}
            alt=""
            src={src}
            onLoad={(e) => {
              setFailed(undefined);
              imageProps?.onLoad?.(e);
            }}
            onError={(e) => {
              setFailed(src);
              imageProps?.onError?.(e);
            }}
          />
        )}
      </span>
      {status && <span aria-hidden className={s.status} data-status={status} />}
    </span>
  );
}
export type AvatarGroupProps = Omit<
  ComponentPropsWithRef<"div">,
  "children"
> & {
  people: readonly AvatarProps[];
  limit?: number;
  size?: AvatarProps["size"];
  shape?: AvatarProps["shape"];
  spacing?: number;
  renderOverflow?: (hidden: readonly AvatarProps[]) => ReactNode;
};
export function AvatarGroup({
  people,
  limit = people.length,
  size = "md",
  shape = "circle",
  spacing = -8,
  renderOverflow,
  className,
  ...props
}: AvatarGroupProps) {
  const shown = people.slice(0, Math.max(0, limit)),
    hidden = people.slice(shown.length);
  return (
    <div
      role="group"
      aria-label="People"
      {...props}
      className={[s.group, className].filter(Boolean).join(" ")}
    >
      {shown.map((p, i) => (
        <span
          className={s.member}
          style={{ marginInlineStart: i ? spacing : 0 }}
          key={p.name + i}
        >
          <Avatar size={size} shape={shape} {...p} />
        </span>
      ))}
      {hidden.length > 0 && (
        <span
          className={s.member}
          style={{ marginInlineStart: shown.length ? spacing : 0 }}
        >
          {renderOverflow?.(hidden) ?? (
            <Avatar
              name={hidden.map((p) => p.name).join(", ")}
              fallback={"+" + hidden.length}
              shape={shape}
              size={size}
            />
          )}
        </span>
      )}
    </div>
  );
}
