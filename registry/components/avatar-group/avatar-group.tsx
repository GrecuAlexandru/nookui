"use client";
import { ButtonBase } from "../../primitives/button/button";
import { type ComponentPropsWithRef, type CSSProperties } from "react";
import { Avatar, type AvatarProps } from "../../primitives/avatar/avatar";
import { Popover } from "../../primitives/popover/popover";
import { Tooltip } from "../../primitives/tooltip/tooltip";
import { SmoothFace } from "../../foundation/smooth-face";
import type { ControlSize } from "../../foundation/field";
import s from "./avatar-group.module.css";
export type Member = Pick<
  AvatarProps,
  "name" | "src" | "fallback" | "status"
> & { id?: string };
export type AvatarGroupProps = Omit<
  ComponentPropsWithRef<"div">,
  "children"
> & {
  members: readonly Member[];
  max?: number;
  label?: string;
  size?: ControlSize;
  shape?: AvatarProps["shape"];
  overlap?: number;
  reverse?: boolean;
  showNames?: boolean;
  tooltipDelay?: number;
  onMemberClick?: (member: Member) => void;
  overflowLabel?: (count: number) => string;
};
export function AvatarGroup({
  members,
  max = 4,
  label = "Team members",
  size = "md",
  shape = "circle",
  overlap = 0.14,
  reverse,
  showNames,
  tooltipDelay = 60,
  overflowLabel = (n) => n + " more members",
  onMemberClick,
  style,
  className,
  ...props
}: AvatarGroupProps) {
  const limit = Math.max(0, Math.floor(max)),
    hidden = members.slice(limit),
    d = { sm: 28, md: 36, lg: 48 }[size];
  return (
    <div
      role="group"
      aria-label={label}
      {...props}
      className={[s.group, className].join(" ")}
      data-reverse={reverse}
      data-shape={shape}
      style={
        {
          "--d": d + "px",
          "--overlap":
            Math.round(d * Math.max(-0.5, Math.min(0.6, overlap))) + "px",
          ...style,
        } as CSSProperties
      }
    >
      {members.slice(0, limit).map((m, i) => {
        const avatar = <Avatar {...m} size={size} shape={shape} aria-hidden />;
        const name = m.status ? m.name + ", " + m.status : m.name;
        return (
          <Tooltip key={m.id ?? m.name + i} content={name} delay={tooltipDelay}>
            {onMemberClick ? (
              <ButtonBase
                aria-label={name}
                onClick={() => onMemberClick(m)}
                className={s.member}
              >
                {avatar}
              </ButtonBase>
            ) : (
              <span
                tabIndex={0}
                role="img"
                aria-label={name}
                className={s.member}
              >
                {avatar}
              </span>
            )}
          </Tooltip>
        );
      })}
      {!!hidden.length && (
        <Popover
          label={label}
          align="end"
          trigger={
            <ButtonBase
              className={s.member + " " + s.more}
              aria-label={overflowLabel(hidden.length)}
            >
              {shape !== "circle" && (
                <SmoothFace radius={shape === "square" ? 3 : "scaled"} />
              )}
              +{hidden.length}
            </ButtonBase>
          }
        >
          <div data-nook-scroll="" className={s.list}>
            {hidden.map((m, i) => {
              const body = (
                <>
                  <Avatar {...m} size="sm" />
                  {m.name}
                </>
              );
              return onMemberClick ? (
                <ButtonBase key={m.id ?? i} onClick={() => onMemberClick(m)}>
                  {body}
                </ButtonBase>
              ) : (
                <div key={m.id ?? i}>{body}</div>
              );
            })}
          </div>
        </Popover>
      )}
      {showNames && (
        <span className={s.names}>{members.map((m) => m.name).join(", ")}</span>
      )}
    </div>
  );
}
