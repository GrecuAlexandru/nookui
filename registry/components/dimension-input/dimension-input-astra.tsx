"use client";
import { HugeiconsIcon } from "@hugeicons/react";
import { Exchange01Icon } from "@hugeicons/core-free-icons";
import { IconMorph } from "../../primitives/icon-morph/icon-morph";
import type { ComponentPropsWithRef } from "react";
import { useControl } from "../../foundation/use-control";
import { SmoothFace } from "../../foundation/smooth-face";
import type { ControlSize } from "../../foundation/field";
import { Button } from "../../primitives/button/button";
import { Tooltip } from "../../primitives/tooltip/tooltip";
import { NumberInput } from "../../primitives/number-input/number-input";
import ui from "../../foundation/surface.module.css";
import "../../foundation/tokens.css";
import {
  type Dimensions,
  dimensionLimit,
  normalizeDimensions,
  proportion,
  resize,
} from "./model";
import s from "./dimension-input.module.css";

export type { Dimensions } from "./model";
export type DimensionInputProps = Omit<
  ComponentPropsWithRef<"div">,
  "defaultValue" | "onChange" | "children"
> & {
  label?: string;
  value?: Dimensions;
  defaultValue?: Dimensions;
  onChange?: (value: Dimensions) => void;
  size?: ControlSize;
  name?: string;
  disabled?: boolean;
  readOnly?: boolean;
  max?: number;
};
const initial = { width: 1600, height: 1000, ratio: 1.6 };
export function DimensionInput({
  label = "Dimensions",
  value,
  defaultValue = initial,
  onChange,
  size = "md",
  name,
  disabled,
  readOnly,
  max = 99999,
  ref,
  className = "",
  ...props
}: DimensionInputProps) {
  const [raw, set, node] = useControl(value, defaultValue, ref);
  const limit = dimensionLimit(max);
  const current = normalizeDimensions(raw, limit);
  const { width, height, ratio } = current;
  const blocked = disabled || readOnly;
  const aspect = ratio ?? width / height;
  const scale = Math.min(172 / aspect, 98);
  const w = Math.max(2, aspect * scale),
    h = Math.max(2, scale);
  function update(next: Dimensions) {
    if (
      blocked ||
      (next.width === width && next.height === height && next.ratio === ratio)
    )
      return;
    set(next);
    onChange?.(next);
  }
  function field(edge: "width" | "height") {
    return (
      <NumberInput
        label={edge === "width" ? "Width" : "Height"}
        size={size}
        controls="none"
        disabled={disabled}
        readOnly={readOnly}
        min={1}
        max={limit}
        formatOptions={{ useGrouping: false, maximumFractionDigits: 0 }}
        // The parent owns form reset. React Aria otherwise replays the
        // initial axis through onChange independently of the other field.
        defaultValue={current[edge]}
        value={current[edge]}
        onChange={(n) => {
          if (Number.isFinite(n)) update(resize(current, edge, n, limit));
        }}
      />
    );
  }
  return (
    <div
      {...props}
      ref={node}
      role="group"
      aria-label={props["aria-label"] ?? label}
      data-size={size}
      className={[ui.stack, s.root, className].join(" ")}
    >
      <div className={s.head}>
        <strong>{label}</strong>
        <span className={s.info}>px</span>
        <Tooltip content="Swap dimensions" disabled={blocked}>
          <Button
            size="sm"
            variant="ghost"
            iconOnly
            aria-label="Swap dimensions"
            disabled={blocked}
            onClick={() =>
              update({
                width: height,
                height: width,
                ...(ratio ? { ratio: 1 / ratio } : {}),
              })
            }
          >
            <HugeiconsIcon icon={Exchange01Icon} size={17} aria-hidden />
          </Button>
        </Tooltip>
      </div>
      <div
        data-dimension-preview=""
        aria-hidden
        data-disabled={disabled}
        data-compact={w < 96 || h < 36}
        className={s.preview}
      >
        <SmoothFace radius={12} />
        <div className={s.frame} style={{ width: w, height: h }}>
          <i />
          <i />
          <i />
          <i />
        </div>
        <span className={s.aspect}>{proportion(width, height, ratio)}</span>
      </div>
      <div className={s.inputs}>
        {field("width")}
        <Tooltip
          content={ratio ? "Unlock aspect ratio" : "Lock aspect ratio"}
          disabled={blocked}
        >
          <Button
            size={size}
            variant={ratio ? "soft" : "ghost"}
            iconOnly
            aria-label="Lock aspect ratio"
            aria-pressed={!!ratio}
            disabled={blocked}
            onClick={() =>
              update(
                ratio
                  ? { width, height }
                  : { width, height, ratio: width / height },
              )
            }
          >
            <IconMorph name="link" active={!!ratio} size={18} />
          </Button>
        </Tooltip>
        {field("height")}
      </div>
      {name && (
        <>
          <input
            type="hidden"
            name={name + ".width"}
            value={width}
            disabled={disabled}
          />
          <input
            type="hidden"
            name={name + ".height"}
            value={height}
            disabled={disabled}
          />
        </>
      )}
    </div>
  );
}
