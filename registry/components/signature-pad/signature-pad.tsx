"use client";
import { IconMorph } from "../../primitives/icon-morph/icon-morph";
import { useControl } from "../../foundation/use-control";
import { SmoothFace } from "../../foundation/smooth-face";
import ui from "../../foundation/surface.module.css";
import s from "../../foundation/editing.module.css";
import type { ControlSize } from "../../foundation/field";
import "../../foundation/tokens.css";
import { Button } from "../../primitives/button/button";
import { useReducedMotion } from "../../foundation/motion";
import { useRef, useEffect, useState, type ComponentPropsWithRef } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Undo02Icon,
  Redo02Icon,
  Delete02Icon,
  Download04Icon,
} from "@hugeicons/core-free-icons";
import {
  signaturePath,
  signatureToSvg,
  signatureToPng,
  type Stroke,
  type Point,
} from "./ink";
import m from "./signature-pad.module.css";
export { signatureToSvg, signatureToPng, type Stroke, type Point } from "./ink";
export type SignaturePadProps = Omit<
  ComponentPropsWithRef<"div">,
  "defaultValue" | "onChange" | "children"
> & {
  label: string;
  signer?: string;
  hint?: string;
  value?: readonly Stroke[];
  defaultValue?: readonly Stroke[];
  onChange?: (v: Stroke[]) => void;
  colors?: readonly string[];
  widths?: readonly number[];
  defaultColor?: string;
  defaultWidth?: number;
  showGuide?: boolean;
  pressure?: boolean;
  replay?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  size?: ControlSize;
  fileName?: string;
  exportFormat?: "svg" | "png";
  onExport?: (blob: Blob) => void;
  error?: string;
  name?: string;
};
export function SignaturePad({
  label,
  signer,
  hint = "Sign here",
  value,
  defaultValue = [],
  onChange,
  colors = ["#25262b", "#2956d6", "#8643bc"],
  widths = [2, 4, 7],
  defaultColor = colors[0] ?? "#25262b",
  defaultWidth = widths.includes(4) ? 4 : (widths[0] ?? 4),
  showGuide = true,
  pressure = true,
  replay = false,
  disabled,
  readOnly,
  size = "md",
  fileName = "signature",
  exportFormat,
  onExport,
  error,
  name,
  ref,
  ...props
}: SignaturePadProps) {
  const [ink, set, node] = useControl<readonly Stroke[], HTMLDivElement>(
      value,
      defaultValue,
      ref,
      { onReset: resetTools },
    ),
    [color, pick] = useState(defaultColor),
    [width, weight] = useState(defaultWidth),
    [line, preview] = useState<Stroke | null>(null),
    [future, redoStack] = useState<(Stroke | "clear")[]>([]),
    [cleared, remember] = useState<Stroke[][]>([]),
    [wipe, sweep] = useState<readonly Stroke[] | null>(null),
    paper = useRef<SVGSVGElement>(null),
    pointer = useRef<number | null>(null),
    locked = disabled || readOnly;

  const pending = useRef<Point[]>([]);
  const lastSample = useRef(0),
    reduced = useReducedMotion(),
    [played, seek] = useState<number | null>(null);
  const playing = played !== null && replay && !reduced && !locked;
  const length = ink.reduce((n, stroke) => n + stroke.points.length, 0);
  useEffect(() => {
    if (!playing) return;
    let frame = 0;
    const start = performance.now();
    // Replay is a linear pointer trace. Keep the whole stroke under two seconds.
    const duration = Math.max(450, Math.min(length * 9, 2000));
    function paint(now: number) {
      const t = (now - start) / duration;
      if (t >= 1) {
        seek(null);
        return;
      }
      seek(Math.max(1, Math.ceil(t * length)));
      frame = requestAnimationFrame(paint);
    }
    frame = requestAnimationFrame(paint);
    return () => cancelAnimationFrame(frame);
  }, [playing, length]);
  function drawing() {
    if (!playing) return line ? [...ink, line] : ink;
    let remaining = played;
    return ink.flatMap((stroke) => {
      if (remaining <= 0) return [];
      const points = stroke.points.slice(0, remaining);
      remaining -= points.length;
      return [{ ...stroke, points }];
    });
  }

  function resetTools() {
    seek(null);
    sweep(null);
    redoStack([]);
    remember([]);
    preview(null);
    pointer.current = null;
    pick(defaultColor);
    weight(defaultWidth);
  }
  function publish(next: Stroke[]) {
    seek(null);
    set(next);
    onChange?.(next);
  }
  function clear() {
    if (locked || !ink.length) return;
    // Commit now. Only an inert visual copy of the old strokes is animated.
    if (!reduced) sweep(ink);
    remember([...cleared, [...ink]]);
    redoStack([]);
    publish([]);
  }
  function undo() {
    if (locked) return;
    sweep(null);
    if (!ink.length) {
      if (!cleared.length) return;
      redoStack([...future, "clear"]);
      publish(cleared.at(-1)!);
      remember(cleared.slice(0, -1));
      return;
    }
    redoStack([...future, ink.at(-1)!]);
    publish(ink.slice(0, -1));
  }
  function redo() {
    if (locked || !future.length) return;
    const next = future.at(-1)!;
    if (next === "clear") clear();
    else publish([...ink, next]);
    redoStack(future.slice(0, -1));
  }
  async function download() {
    const blob =
      exportFormat === "png"
        ? await signatureToPng(ink)
        : new Blob([signatureToSvg(ink)], { type: "image/svg+xml" });
    if (onExport) {
      onExport(blob);
      return;
    }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = fileName + "." + exportFormat;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  function sample(e: React.PointerEvent<SVGSVGElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const batch = e.nativeEvent.getCoalescedEvents?.();
    for (const point of batch?.length ? batch : [e]) {
      const x = ((point.clientX - rect.left) * 600) / rect.width,
        y = ((point.clientY - rect.top) * 228) / rect.height,
        last = pending.current.at(-1);
      if (last && Math.hypot(last.x - x, last.y - y) < 0.75) continue;
      const speed = last
        ? Math.hypot(last.x - x, last.y - y) /
          Math.max(4, point.timeStamp - lastSample.current)
        : 0;
      lastSample.current = point.timeStamp;
      pending.current.push({
        x,
        y,
        p:
          pressure && point.pointerType === "pen" && point.pressure
            ? point.pressure
            : pressure
              ? 0.25 + 0.5 / (1 + speed)
              : 0.5,
      });
    }
    preview({ points: [...pending.current], color, width });
  }
  return (
    <div
      {...props}
      ref={node}
      className={[ui.stack, props.className].join(" ")}
      data-size={size}
    >
      <div className={s.header}>
        <span>{label}</span>
        <span className={s.sub}>{signer}</span>
      </div>
      <div className={[s.surface, m.paper].join(" ")} data-disabled={disabled}>
        <SmoothFace />
        {showGuide && (
          <div className={m.guide}>
            {!ink.length && !line && <span>{hint}</span>}
          </div>
        )}
        <svg
          ref={paper}
          viewBox="0 0 600 228"
          preserveAspectRatio="none"
          className={m.pad}
          aria-label={label}
          role="img"
          tabIndex={locked ? -1 : 0}
          onKeyDown={(e) => {
            if (e.key === "Delete" && !locked) {
              e.preventDefault();
              clear();
            } else if (
              (e.ctrlKey || e.metaKey) &&
              e.key.toLowerCase() === "z"
            ) {
              e.preventDefault();
              if (e.shiftKey) redo();
              else undo();
            }
          }}
          onPointerDown={(e) => {
            if (locked || e.button !== 0 || !e.isPrimary) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            seek(null);
            sweep(null);
            pointer.current = e.pointerId;
            pending.current = [];
            sample(e);
          }}
          onPointerMove={(e) => {
            if (e.pointerId === pointer.current) sample(e);
          }}
          onPointerUp={(e) => {
            if (e.pointerId !== pointer.current) return;
            sample(e);
            pointer.current = null;
            publish([...ink, { color, width, points: pending.current }]);
            redoStack([]);
            preview(null);
          }}
          onLostPointerCapture={(e) => {
            if (e.pointerId === pointer.current) {
              pointer.current = null;
              preview(null);
            }
          }}
        >
          {drawing().map((stroke, i) => (
            <path key={i} d={signaturePath(stroke)} fill={stroke.color} />
          ))}
        </svg>
        {!reduced && wipe && !ink.length && !line && (
          <svg
            className={m.wipe}
            viewBox="0 0 600 228"
            preserveAspectRatio="none"
            aria-hidden
            onAnimationEnd={() => sweep(null)}
          >
            {wipe.map((stroke, i) => (
              <path key={i} d={signaturePath(stroke)} fill={stroke.color} />
            ))}
          </svg>
        )}
      </div>
      {!readOnly && (
        <div className={[s.wrap, m.tools].join(" ")}>
          {colors.length > 1 && (
            <div
              className={[s.buttons, m.group].join(" ")}
              role="group"
              aria-label="Ink color"
            >
              <SmoothFace radius={10} />
              {colors.map((c) => (
                <Button
                  key={c}
                  aria-pressed={color === c}
                  aria-label={"Ink " + c}
                  disabled={disabled}
                  size="sm"
                  iconOnly
                  variant={color === c ? "secondary" : "ghost"}
                  onClick={() => pick(c)}
                >
                  <i
                    className={m.dot + " " + m.ink}
                    style={{ backgroundColor: c }}
                  />
                </Button>
              ))}
            </div>
          )}
          {widths.length > 1 && (
            <div
              className={[s.buttons, m.group].join(" ")}
              role="group"
              aria-label="Stroke width"
            >
              <SmoothFace radius={10} />
              {widths.map((w) => (
                <Button
                  size="sm"
                  key={w}
                  aria-label={"Width " + w}
                  aria-pressed={width === w}
                  iconOnly
                  disabled={disabled}
                  variant={width === w ? "secondary" : "ghost"}
                  onClick={() => weight(w)}
                >
                  <i
                    className={m.dot}
                    style={{ width: w + 2, height: w + 2 }}
                  />
                </Button>
              ))}
            </div>
          )}
          <div
            className={[s.buttons, m.group, m.actions].join(" ")}
            role="group"
            aria-label="Signature actions"
          >
            <SmoothFace radius={10} />
            {replay && !reduced && (
              <Button
                aria-label={playing ? "Stop replay" : "Replay"}
                disabled={disabled || !length}
                variant="ghost"
                size="sm"
                iconOnly
                onClick={() => seek(playing ? null : 0)}
              >
                <IconMorph name="play" active={playing} size="button" />
              </Button>
            )}
            {(
              [
                ["Undo", Undo02Icon, undo, !ink.length && !cleared.length],
                ["Redo", Redo02Icon, redo, !future.length],
                ["Clear", Delete02Icon, clear, !ink.length],
                ["Download", Download04Icon, download, !ink.length],
              ] as const
            ).map(([text, icon, action, off]) =>
              text === "Download" && !exportFormat ? null : (
                <Button
                  key={String(text)}
                  aria-label={String(text)}
                  iconOnly
                  variant="ghost"
                  disabled={disabled || !!off}
                  size="sm"
                  onClick={() => {
                    if (text !== "Download")
                      paper.current?.focus({ preventScroll: true });
                    void action();
                  }}
                >
                  <HugeiconsIcon icon={icon} />
                </Button>
              ),
            )}
          </div>
        </div>
      )}
      {error && (
        <span role="alert" className={ui.error}>
          {error}
        </span>
      )}
      {name && (
        <input
          type="hidden"
          name={name}
          disabled={disabled}
          value={JSON.stringify(ink)}
        />
      )}
    </div>
  );
}
