"use client";
import { HugeiconsIcon } from "@hugeicons/react";
import { Target02Icon } from "@hugeicons/core-free-icons";
import {
  useId,
  useRef,
  type ComponentPropsWithRef,
  type ReactNode,
  type PointerEvent,
} from "react";
import { useControl } from "../../foundation/use-control";
import { Slider } from "../../primitives/slider/slider";
import { RollingValue } from "../../foundation/rolling-value";
import { Button } from "../../primitives/button/button";
import type { ControlSize } from "../../foundation/field";
import ui from "../../foundation/surface.module.css";
import clip from "../../foundation/smooth.module.css";
import "../../foundation/tokens.css";
import { percent, crop, type FocalPosition } from "./model";
import s from "./focal-point.module.css";

export { crop, type FocalPosition } from "./model";
export type FocalPointProps = Omit<
  ComponentPropsWithRef<"div">,
  "defaultValue" | "onChange" | "children"
> & {
  image: ReactNode;
  aspectRatio: number;
  label?: string;
  name?: string;
  size?: ControlSize;
  value?: FocalPosition;
  defaultValue?: FocalPosition;
  onChange?: (value: FocalPosition) => void;
  disabled?: boolean;
  readOnly?: boolean;
};
const center = { x: 50, y: 50 };
const formats = [
  ["4∶5", 0.8],
  ["1∶1", 1],
  ["3∶1", 3],
] as const;
export function FocalPoint({
  image,
  aspectRatio,
  label = "Focal point",
  name,
  size = "md",
  disabled,
  readOnly,
  value,
  defaultValue = center,
  onChange,
  ref,
  className = "",
  ...props
}: FocalPointProps) {
  const drag = useRef<{ id: number; point: FocalPosition } | null>(null);
  const [raw, set, node] = useControl(value, defaultValue, ref, {
    onReset: () => {
      drag.current = null;
    },
  });
  const hint = useId();
  const point = { x: percent(raw.x), y: percent(raw.y) };
  const ratio =
    Number.isFinite(aspectRatio) && aspectRatio > 0 ? aspectRatio : 1;
  const blocked = disabled || readOnly;
  function update(next: FocalPosition) {
    if (blocked) return;
    const x = percent(next.x),
      y = percent(next.y);
    if (x === point.x && y === point.y) return;
    set({ x, y });
    onChange?.({ x, y });
  }
  function move(e: PointerEvent<HTMLDivElement>) {
    if (drag.current?.id !== e.pointerId) return;
    const rect = e.currentTarget.getBoundingClientRect();
    update({
      x: ((e.clientX - rect.left) * 100) / rect.width,
      y: ((e.clientY - rect.top) * 100) / rect.height,
    });
  }
  function cancel() {
    const d = drag.current;
    drag.current = null;
    if (d) update(d.point);
  }
  function axis(key: "x" | "y", caption: string) {
    return (
      <div className={s.axis}>
        <span aria-hidden>{key.toUpperCase()}</span>
        <Slider
          hideLabel
          showValue={false}
          label={caption}
          size={size}
          value={[point[key]]}
          formatValue={(n) => n + "%"}
          disabled={blocked}
          onChange={([next]) => {
            if (next !== undefined) update({ ...point, [key]: next });
          }}
        />
        <span className={s.number} aria-hidden>
          <RollingValue value={point[key]} text={point[key] + "%"} />
        </span>
        {name && (
          <input
            type="hidden"
            name={name + "." + key}
            value={point[key]}
            disabled={disabled}
          />
        )}
      </div>
    );
  }
  return (
    <div
      {...props}
      role="group"
      aria-label={props["aria-label"] ?? label}
      ref={node}
      className={[ui.stack, s.root, className].join(" ")}
      data-size={size}
      aria-disabled={disabled}
    >
      <div className={s.header}>
        <strong>{label}</strong>
        <Button
          variant="ghost"
          size="sm"
          disabled={blocked}
          aria-label="Center focal point"
          onClick={() => update(center)}
        >
          <HugeiconsIcon
            icon={Target02Icon}
            size={15}
            strokeWidth={2}
            aria-hidden
          />
          Center
        </Button>
      </div>
      <div
        data-focal-surface=""
        role="group"
        aria-label={`Focal point at ${point.x}% across, ${point.y}% down`}
        aria-describedby={hint}
        tabIndex={disabled ? -1 : 0}
        className={s.surface}
        data-blocked={blocked}
        style={{ aspectRatio: ratio }}
        onPointerDown={(e) => {
          if (blocked || e.button !== 0 || drag.current) return;
          e.currentTarget.focus({ preventScroll: true });
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = { id: e.pointerId, point };
          move(e);
        }}
        onPointerMove={move}
        onPointerUp={(e) => {
          if (e.pointerId === drag.current?.id) drag.current = null;
        }}
        onPointerCancel={(e) => {
          if (e.pointerId === drag.current?.id) cancel();
        }}
        onLostPointerCapture={(e) => {
          if (e.pointerId === drag.current?.id) cancel();
        }}
        onKeyDown={(e) => {
          if (blocked || e.altKey || e.ctrlKey || e.metaKey) return;
          if (e.key === "Escape" && drag.current) {
            e.preventDefault();
            cancel();
            return;
          }
          if (
            drag.current ||
            !["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)
          )
            return;
          e.preventDefault();
          const step = e.shiftKey ? 10 : 1;
          update({
            x:
              point.x +
              (e.key === "ArrowLeft"
                ? -step
                : e.key === "ArrowRight"
                  ? step
                  : 0),
            y:
              point.y +
              (e.key === "ArrowUp" ? -step : e.key === "ArrowDown" ? step : 0),
          });
        }}
      >
        <div className={s.photo + " " + clip.clip}>
          {image}
          <span className={s.ruleX} style={{ left: point.x + "%" }} />
          <span className={s.ruleY} style={{ top: point.y + "%" }} />
          <span
            className={s.mark}
            style={{ left: point.x + "%", top: point.y + "%" }}
          />
        </div>
      </div>
      <span id={hint} className={s.hint}>
        {blocked ? (
          "Image position"
        ) : (
          <>
            Tap or drag to position.
            <span className={s.keys}> Use arrows to fine-tune.</span>
          </>
        )}
      </span>
      <div className={s.axes}>
        {axis("x", "Horizontal position")}
        {axis("y", "Vertical position")}
      </div>
      <div className={s.samples} aria-label="Crop previews" role="group">
        {formats.map(([title, target]) => (
          <div key={title} className={s.sample} dir="ltr">
            <div
              data-focal-crop=""
              className={s.crop + " " + clip.clip}
              style={{ aspectRatio: target }}
              aria-hidden
            >
              <div className={s.photo} style={crop(point, ratio, target)}>
                {image}
              </div>
            </div>
            {title}
          </div>
        ))}
      </div>
    </div>
  );
}
