"use client";
import { IconMorph } from "../../primitives/icon-morph/icon-morph";
import { useFitWidth, type WidthMode } from "../../foundation/fit-width";
import { SmoothFace } from "../../foundation/smooth-face";
import ui from "../../foundation/surface.module.css";
import s from "../../foundation/editing.module.css";
import type { ControlSize } from "../../foundation/field";
import "../../foundation/tokens.css";
import { useTask } from "../../foundation/use-task";
import { useControl } from "../../foundation/use-control";
import { Button, InsetButton } from "../../primitives/button/button";
import { Input } from "../../primitives/input/input";
import { Tooltip } from "../../primitives/tooltip/tooltip";
import {
  useState,
  useRef,
  useSyncExternalStore,
  type ComponentPropsWithRef,
} from "react";
import {
  ColorArea,
  ColorThumb,
  parseColor,
  type Color,
} from "react-aria-components";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Tick02Icon,
  AlertCircleIcon,
  Add01Icon,
  DropperIcon,
} from "@hugeicons/core-free-icons";
import { Slider } from "../../primitives/slider/slider";
import { MorphSelect } from "../../primitives/morph-select/morph-select";
import { Popover, PopoverClose } from "../../primitives/popover/popover";
import {
  colorText,
  readColor,
  hex,
  contrast,
  type ColorFormat,
} from "./formats";
import m from "./color-picker.module.css";
export { colorText, readColor, contrast, type ColorFormat } from "./formats";
export type ColorPickerProps = Omit<
  ComponentPropsWithRef<"div">,
  "defaultValue" | "onChange" | "children"
> & {
  widthMode?: WidthMode;
  label: string;
  value?: string;
  defaultValue?: string;
  onChange?: (hex: string) => void;
  size?: ControlSize;
  name?: string;
  alpha?: boolean;
  swatches?: readonly string[];
  defaultSwatches?: readonly string[];
  onSwatchesChange?: (colors: string[]) => void;
  maxSwatches?: number;
  format?: ColorFormat;
  defaultFormat?: ColorFormat;
  onFormatChange?: (format: ColorFormat) => void;
  inline?: boolean;
  disabled?: boolean;
  eyeDropper?: boolean;
  background?: string;
  error?: string;
  showSwatches?: boolean;
};
const noop = () => () => {};
type Dropper = new () => { open: () => Promise<{ sRGBHex: string }> };
export function ColorPicker({
  widthMode = "fill",
  label,
  value,
  defaultValue = "#7254D6",
  onChange,
  size = "md",
  name,
  alpha = true,
  swatches,
  defaultSwatches = ["#242528", "#218C68", "#316AFE", "#9254DB", "#EB5549"],
  onSwatchesChange,
  maxSwatches = 10,
  format,
  defaultFormat = "hex",
  onFormatChange,
  inline,
  disabled,
  eyeDropper = true,
  background,
  error,
  showSwatches = true,
  ref,
  ...props
}: ColorPickerProps) {
  const copy = useTask(1400);
  const measure = useFitWidth(widthMode);
  const trigger = useRef<HTMLButtonElement>(null);
  const [overlap, setOverlap] = useState(0);
  const [local, set, root] = useControl<Color, HTMLDivElement>(
      undefined,
      readColor(defaultValue) ?? parseColor("#000000"),
      ref,
      { onReset: discardDraft },
    ),
    [fmt, switchFormat] = useState(defaultFormat),
    mode = format ?? fmt;
  const [saved, store] = useState(defaultSwatches),
    colors = swatches ?? saved,
    [draft, type] = useState<string | null>(null),
    [bad, invalid] = useState(false),
    available = useSyncExternalStore(
      noop,
      () => "EyeDropper" in window,
      () => false,
    ),
    drag = useRef<number | null>(null);
  const source =
      value && value.toUpperCase() !== hex(local)
        ? (readColor(value) ?? local)
        : local,
    current = alpha ? source : source.withChannelValue("alpha", 1),
    text = colorText(current, mode),
    code = hex(current);

  function discardDraft() {
    type(null);
    invalid(false);
  }
  function update(c: Color) {
    const next = alpha ? c : c.withChannelValue("alpha", 1);
    set(next);
    onChange?.(hex(next));
    discardDraft();
  }
  function apply() {
    if (draft === null) return;
    const parsed = readColor(draft);
    if (parsed) update(parsed);
    else invalid(true);
  }
  function save(next: string[]) {
    store(next);
    onSwatchesChange?.(next);
  }
  function move(a: number, b: number) {
    if (a === b || b < 0 || b >= colors.length) return;
    const list = [...colors];
    list.splice(b, 0, ...list.splice(a, 1));
    save(list);
  }
  const bg = background ? readColor(background) : null;
  const hsb = current.toFormat("hsb");
  const hue = Math.round(hsb.getChannelValue("hue"));
  const opacity = Math.round(current.getChannelValue("alpha") * 100);
  const panel = (
    <div className={m.panel} data-disabled={disabled} data-inline={!!inline}>
      {inline && <SmoothFace />}
      <div className={m.heading}>
        <span className={m.chip}>
          <i style={{ backgroundColor: code }} />
        </span>
        <strong>
          {label}
          {!inline && <small>{code}</small>}
        </strong>
        {available && eyeDropper && (
          <Button
            aria-label="Sample a color"
            variant="ghost"
            size="sm"
            iconOnly
            disabled={disabled}
            onClick={async () => {
              const Picker = (window as Window & { EyeDropper?: Dropper })
                .EyeDropper;
              if (!Picker) return;
              try {
                update(parseColor((await new Picker().open()).sRGBHex));
              } catch {
                return;
              }
            }}
          >
            <HugeiconsIcon icon={DropperIcon} />
          </Button>
        )}
        <Button
          size="sm"
          iconOnly
          aria-label={
            copy.phase === "success"
              ? "Copied"
              : copy.phase === "error"
                ? "Retry copy"
                : "Copy color"
          }
          variant={copy.phase === "error" ? "destructiveSoft" : "ghost"}
          disabled={disabled}
          onClick={() =>
            void copy.run(() => navigator.clipboard.writeText(text))
          }
        >
          {copy.phase === "error" ? (
            <HugeiconsIcon icon={AlertCircleIcon} className={s.swap} />
          ) : (
            <IconMorph
              name="copy"
              active={copy.phase === "success"}
              size="button"
            />
          )}
        </Button>
        {!inline && (
          <PopoverClose asChild>
            <Button iconOnly size="sm" variant="ghost" aria-label="Done">
              <HugeiconsIcon icon={Tick02Icon} />
            </Button>
          </PopoverClose>
        )}
      </div>
      <ColorArea
        className={m.plane}
        aria-label={label}
        colorSpace="hsb"
        xChannel="saturation"
        yChannel="brightness"
        value={current}
        onChange={update}
        isDisabled={disabled}
      >
        <ColorThumb className={m.thumb} />
      </ColorArea>
      <div className={m.sliders}>
        {(["hue", "alpha"] as const).map((channel) => {
          const isHue = channel === "hue";
          if (!isHue && !alpha) return null;
          const amount = isHue ? hue : opacity;
          const unit = isHue ? "°" : "%";
          return (
            <div className={m.rail} data-channel={channel} key={channel}>
              <Slider
                className={m.strip}
                label={isHue ? "Hue" : "Opacity"}
                hideLabel
                showValue={false}
                size="sm"
                disabled={disabled}
                max={isHue ? 360 : 100}
                value={[amount]}
                formatValue={(v) => v + unit}
                style={
                  {
                    "--tone": isHue ? `hsl(${hue} 100% 50%)` : code,
                    "--opaque": current
                      .withChannelValue("alpha", 1)
                      .toString("hex"),
                  } as React.CSSProperties
                }
                onChange={([next]) => {
                  if (next != null)
                    update(
                      isHue
                        ? hsb.withChannelValue("hue", next)
                        : current.withChannelValue("alpha", next / 100),
                    );
                }}
              />
              <span className={m.reading} aria-hidden>
                {amount}
                {unit}
              </span>
            </div>
          );
        })}
      </div>
      <div className={[ui.field, s.field, m.edit].join(" ")} aria-invalid={bad}>
        <SmoothFace />
        <MorphSelect
          className={m.format}
          label="Color format"
          hideLabel
          size="sm"
          variant="ghost"
          panelWidth={120}
          disabled={disabled}
          value={mode}
          items={["hex", "rgb", "hsl", "oklch"].map((key) => ({
            value: key,
            label: key.toUpperCase(),
          }))}
          onChange={(value) => {
            const f = value as ColorFormat;
            switchFormat(f);
            onFormatChange?.(f);
            discardDraft();
          }}
        />
        <span className={s.divider} />{" "}
        <Input
          variant="inset"
          key={mode}
          aria-label="Color value"
          spellCheck={false}
          aria-invalid={bad}
          value={draft ?? text}
          disabled={disabled}
          onChange={(e) => {
            type(e.target.value);
            invalid(false);
          }}
          onBlur={apply}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              apply();
            } else if (e.key === "Escape" && draft != null) {
              discardDraft();
              e.stopPropagation();
            }
          }}
        />
      </div>
      {bad && (
        <span className={ui.error} role="alert">
          Enter a valid color.
        </span>
      )}
      {showSwatches && (
        <div className={m.palette} role="group" aria-label="Swatches">
          {colors.map((c, i) => (
            <Tooltip
              key={c + i}
              content="Alt + arrow moves · Delete removes"
              disabled={disabled}
            >
              <InsetButton
                radius={7}
                className={m.swatch}
                disabled={disabled}
                aria-pressed={c.toUpperCase() === code}
                aria-label={"Use " + c}
                style={{ "--smooth-fill": c } as React.CSSProperties}
                draggable={!disabled}
                onDragStart={() => {
                  drag.current = i;
                }}
                onDragEnd={() => {
                  drag.current = null;
                }}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  if (drag.current != null) move(drag.current, i);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Delete" || e.key === "Backspace") {
                    e.preventDefault();
                    const row = e.currentTarget.parentElement;
                    save(colors.filter((_, k) => k !== i));
                    requestAnimationFrame(() => {
                      if (
                        !row?.isConnected ||
                        document.activeElement !== document.body
                      )
                        return;
                      const buttons =
                        row.querySelectorAll<HTMLButtonElement>(
                          "button:enabled",
                        );
                      buttons[Math.min(i, buttons.length - 1)]?.focus();
                    });
                  }
                  if (e.altKey && ["ArrowRight", "ArrowLeft"].includes(e.key)) {
                    e.preventDefault();
                    const pos = i + (e.key === "ArrowRight" ? 1 : -1),
                      row = e.currentTarget.parentElement;
                    move(i, pos);
                    requestAnimationFrame(() =>
                      row?.querySelectorAll("button")[pos]?.focus(),
                    );
                  }
                }}
                onClick={() => {
                  const parsed = readColor(c);
                  if (parsed) update(parsed);
                }}
              />
            </Tooltip>
          ))}
          <Button
            iconOnly
            size="sm"
            variant="ghost"
            aria-label="Save swatch"
            disabled={
              disabled ||
              colors.length >= maxSwatches ||
              colors.some((c) => c.toUpperCase() === code)
            }
            onClick={() => save([...colors, code])}
          >
            <HugeiconsIcon icon={Add01Icon} />
          </Button>
        </div>
      )}
      {bg && (
        <span className={m.contrast}>
          Contrast {contrast(current, bg).toFixed(2)}∶1
        </span>
      )}
    </div>
  );
  return (
    <div
      {...props}
      className={[ui.stack, props.className].join(" ")}
      ref={root}
      data-size={size}
    >
      {inline ? (
        panel
      ) : (
        <Popover
          label={label}
          onOpenChange={(open) => {
            if (open) {
              setOverlap(trigger.current?.offsetHeight ?? 0);
              discardDraft();
            }
          }}
          align="start"
          sideOffset={-overlap}
          className={m.popover}
          trigger={
            <Button
              disabled={disabled}
              variant="secondary"
              size={size}
              ref={trigger}
              className={m.trigger}
              data-width={widthMode}
              aria-invalid={!!error}
              aria-label={label + ", " + code}
            >
              <span className={m.chip}>
                <i style={{ backgroundColor: code }} />
              </span>
              <span className={widthMode === "content" ? s.fit : m.summary}>
                <span ref={measure} className={m.caption}>
                  <small>{label}</small>
                  <span key={mode} className={[s.clip, s.swap].join(" ")}>
                    {text}
                  </span>
                </span>
              </span>
              <IconMorph
                name="chevron"
                active={false}
                size="button"
                data-disclosure=""
              />
            </Button>
          }
        >
          {panel}
        </Popover>
      )}
      {error && (
        <span role="alert" className={ui.error}>
          {error}
        </span>
      )}
      {name && (
        <input type="hidden" name={name} disabled={disabled} value={code} />
      )}
    </div>
  );
}
