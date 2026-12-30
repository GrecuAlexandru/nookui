"use client";
import { useId, useState, type ComponentPropsWithRef } from "react";
import { Button } from "../../primitives/button/button";
import { SegmentedControl } from "../../primitives/segmented-control/segmented-control";
import { HugeiconsIcon } from "@hugeicons/react";
import { Add01Icon, MinusSignIcon } from "@hugeicons/core-free-icons";
import { useControl } from "../../foundation/use-control";
import { SmoothFace } from "../../foundation/smooth-face";
import type { ControlSize } from "../../foundation/field";
import ui from "../../foundation/surface.module.css";
import field from "../../foundation/field.module.css";
import "../../foundation/tokens.css";
import {
  edges,
  edit,
  normalize,
  shorthand,
  type Edge,
  type Spacing,
  type LinkMode,
} from "./model";
import s from "./spacing-editor.module.css";

export type { Edge, Spacing, LinkMode } from "./model";
export type SpacingEditorProps = Omit<
  ComponentPropsWithRef<"div">,
  "defaultValue" | "onChange" | "children"
> & {
  value?: Spacing;
  defaultValue?: Spacing;
  onChange?: (value: Spacing) => void;
  mode?: LinkMode;
  defaultMode?: LinkMode;
  onModeChange?: (mode: LinkMode) => void;
  label?: string;
  name?: string;
  size?: ControlSize;
  disabled?: boolean;
  readOnly?: boolean;
};
const initial = { top: 0, right: 0, bottom: 0, left: 0 };
const modes = ["all", "pairs", "separate"] as const;
const titles = {
  all: "All",
  pairs: "Pairs",
  separate: "Separate",
  top: "Top",
  right: "Right",
  bottom: "Bottom",
  left: "Left",
};
type Draft = { edge: Edge; from: number; text: string };

export function SpacingEditor({
  value,
  defaultValue = initial,
  onChange,
  mode,
  defaultMode = "pairs",
  onModeChange,
  label = "Padding",
  name,
  size = "md",
  disabled,
  readOnly,
  ref,
  className = "",
  ...props
}: SpacingEditorProps) {
  const [draft, write] = useState<Draft | null>(null);
  const [localMode, setMode] = useState(defaultMode);
  const [raw, set, node] = useControl(value, defaultValue, ref, {
    onReset: () => {
      write(null);
      setMode(defaultMode);
    },
  });
  const current = normalize(raw);
  const link = mode ?? localMode;
  const blocked = disabled || readOnly;
  const id = useId();
  // Keep the preview responsive even when all four insets grow together.
  const scale = 40 / (36 + Math.max(...Object.values(current)));
  function editor(edge: Edge) {
    const n = current[edge];
    const active = !blocked && draft?.edge === edge && draft.from === n;
    const numeric = active && draft.text.trim() ? Number(draft.text) : n;
    function commit(delta = 0) {
      if (
        !blocked &&
        Number.isFinite(numeric) &&
        (delta || (active && draft.text.trim()))
      ) {
        const next = edit(current, link, edge, numeric + delta);
        if (edges.some((side) => next[side] !== current[side])) {
          set(next);
          onChange?.(next);
        }
      }
      write(null);
    }
    const inputId = id + "-" + edge;
    return (
      <div key={edge} className={s.edge} style={{ gridArea: edge }}>
        <label htmlFor={inputId}>{titles[edge]}</label>
        <span className={field.frame}>
          <input
            id={inputId}
            type="number"
            inputMode="numeric"
            min={0}
            max={256}
            disabled={disabled}
            readOnly={readOnly}
            className={[field.input, field[size], s.input].join(" ")}
            name={name ? name + "." + edge : undefined}
            value={active ? draft.text : n}
            onChange={(e) =>
              write({ edge, from: n, text: e.currentTarget.value })
            }
            onBlur={() => commit()}
            onKeyDown={(e) => {
              if (e.nativeEvent.isComposing) return;
              if (e.key === "Escape" && active) {
                e.preventDefault();
                e.stopPropagation();
                write(null);
              }
              if (e.key === "Enter") {
                e.preventDefault();
                commit();
              }
              if (
                !blocked &&
                !e.altKey &&
                !e.metaKey &&
                !e.ctrlKey &&
                (e.key === "ArrowUp" || e.key === "ArrowDown")
              ) {
                e.preventDefault();
                const delta = e.key === "ArrowUp" ? 1 : -1;
                if (delta > 0 ? numeric < 256 : numeric > 0) commit(delta);
              }
            }}
          />
          <SmoothFace className={field.face} ringClassName={field.ring} />
          <span className={s.steps}>
            {([-1, 1] as const).map((delta) => (
              <Button
                key={delta}
                size="sm"
                variant="ghost"
                iconOnly
                className={s.step}
                aria-label={(delta > 0 ? "Increase " : "Decrease ") + edge}
                aria-controls={inputId}
                disabled={
                  blocked || (delta > 0 ? numeric >= 256 : numeric <= 0)
                }
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => commit(delta)}
              >
                <HugeiconsIcon
                  icon={delta > 0 ? Add01Icon : MinusSignIcon}
                  size={14}
                  aria-hidden
                />
              </Button>
            ))}
          </span>
        </span>
      </div>
    );
  }
  return (
    <div
      {...props}
      ref={node}
      role="group"
      aria-label={props["aria-label"] ?? label}
      className={[ui.stack, s.root, className].join(" ")}
      data-size={size}
    >
      <div className={s.head}>
        <strong>{label}</strong>
        <output dir="ltr" data-spacing-output="">
          {shorthand(current)}
        </output>
      </div>
      <SegmentedControl
        label="Link edges"
        fullWidth
        className={s.modes}
        size={size}
        options={modes.map((value) => ({ value, label: titles[value] }))}
        value={link}
        disabled={blocked}
        onChange={(value) => {
          const next = modes.find((mode) => mode === value);
          if (!next || next === link) return;
          setMode(next);
          onModeChange?.(next);
        }}
      />
      <div className={s.map} dir="ltr">
        {edges.map(editor)}
        <div
          className={s.preview}
          data-spacing-preview=""
          data-disabled={disabled}
          aria-hidden
        >
          <span
            style={{
              inset: edges.map((edge) => current[edge] * scale + "%").join(" "),
            }}
          />
        </div>
      </div>
    </div>
  );
}
