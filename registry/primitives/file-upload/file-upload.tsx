"use client";
import { AnimatePresence, motion, useIsPresent } from "motion/react";
import { presets, useReducedMotion } from "../../foundation/motion";
import { Feedback, CloseMark } from "../../foundation/feedback";
import "../../foundation/tokens.css";
import s from "./file-upload.module.css";
import smooth from "../../foundation/smooth.module.css";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  AlertCircleIcon,
  ArrowUp02Icon,
  CloudUploadIcon,
  File01Icon,
  FileAudioIcon,
  FileImageIcon,
  FileVideoIcon,
  Image02Icon,
  LoaderCircleIcon,
  MusicNote01Icon,
  Tick02Icon,
} from "@hugeicons/core-free-icons";
import { SmoothFace } from "../../foundation/smooth-face";
import { useControl } from "../../foundation/use-control";
import { type ControlSize } from "../../foundation/field";
import ui from "../../foundation/surface.module.css";
import { useState, useId, type Ref, type ReactNode } from "react";
function syncFiles(input: HTMLInputElement, data: FileList) {
  input.files = data;
}
export type FileUploadProps = {
  label: string;
  description?: ReactNode;
  browseLabel?: string;
  accept?: string;
  multiple?: boolean;
  maxFiles?: number;
  maxBytes?: number;
  disabled?: boolean;
  required?: boolean;
  loading?: boolean;
  name?: string;
  error?: string;
  size?: ControlSize;
  variant?: "dropzone" | "compact" | "soft" | "illustrated" | "gradient";
  onChange?: (files: File[]) => void;
  ref?: Ref<HTMLInputElement>;
  renderFile?: (file: File) => ReactNode;
};

function UploadIllustration({
  gradient,
  invalid,
  busy,
}: {
  gradient: boolean;
  invalid: boolean;
  busy?: boolean;
}) {
  const symbol = busy
    ? LoaderCircleIcon
    : invalid
      ? AlertCircleIcon
      : gradient
        ? CloudUploadIcon
        : Image02Icon;
  const cards = gradient ? [symbol] : [File01Icon, MusicNote01Icon, symbol];
  return (
    <span aria-hidden className={s.cards}>
      {cards.map((icon, index) => (
        <span key={index} className={s.card}>
          <SmoothFace radius={gradient ? 15 : 9} />
          <HugeiconsIcon
            icon={icon}
            size={gradient ? 28 : 23}
            strokeWidth={1.65}
          />
        </span>
      ))}
    </span>
  );
}

function UploadTray({
  busy,
  invalid,
  filled,
}: {
  busy?: boolean;
  invalid: boolean;
  filled: boolean;
}) {
  const state = busy ? "busy" : invalid ? "error" : filled ? "ready" : "idle";
  return (
    <svg
      className={s.tray}
      aria-hidden="true"
      focusable="false"
      width="64"
      height="64"
      viewBox="0 0 64 64"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <g className={s.guide} stroke="none" fill="currentColor">
        {[8, 14, 20, 26, 32, 38, 44, 50, 56].map((x, i) =>
          [8, 14, 20, 26, 32, 38, 44, 50, 56].map((y, j) => {
            const d = Math.hypot(i - 4, j - 4);
            if (d < 3.25 || d > 4.6) return null;
            return (
              <circle key={i * 10 + j} cx={x} cy={y} r={d > 4 ? 0.7 : 1.05} />
            );
          }),
        )}
      </g>
      <g className={s.base} strokeWidth="1.6">
        <path
          className={s.slot}
          d="M15 38 Q15 35 18 35 H46 Q49 35 49 38 V43 Q49 48 44 48 H20 Q15 48 15 43Z"
        />
        <path d="M21 40.5H43" strokeWidth="2" />
      </g>
      <g key={state} className={s.signal}>
        <g className={s.arrow}>
          <HugeiconsIcon
            x={20}
            y={9}
            size={24}
            strokeWidth={2.2}
            icon={
              busy
                ? LoaderCircleIcon
                : invalid
                  ? AlertCircleIcon
                  : filled
                    ? Tick02Icon
                    : ArrowUp02Icon
            }
          />
        </g>
      </g>
    </svg>
  );
}
function bytes(size: number) {
  return size < 1024
    ? size + " B"
    : size < 1048576
      ? (size / 1024).toFixed(1) + " KB"
      : (size / 1048576).toFixed(1) + " MB";
}
function FileRow({
  file,
  children,
  locked,
  remove,
}: {
  file: File;
  children: ReactNode;
  locked?: boolean;
  remove: () => void;
}) {
  const present = useIsPresent();
  return (
    <div inert={!present} className={s.row}>
      <SmoothFace radius={9} />
      <HugeiconsIcon
        aria-hidden
        size={19}
        icon={
          file.type.startsWith("image/")
            ? FileImageIcon
            : file.type.startsWith("audio/")
              ? FileAudioIcon
              : file.type.startsWith("video/")
                ? FileVideoIcon
                : File01Icon
        }
      />
      <span className={s.filename}>{children}</span>
      <span className={ui.hint}>{bytes(file.size)}</span>
      <button
        type="button"
        className={ui.action}
        disabled={locked}
        aria-label={"Remove " + file.name}
        onClick={remove}
      >
        <SmoothFace radius={7} />
        <CloseMark />
      </button>
    </div>
  );
}
export function FileUpload({
  label,
  description,
  browseLabel,
  accept,
  multiple,
  maxFiles = Infinity,
  maxBytes = Infinity,
  disabled,
  required,
  loading,
  name,
  error,
  size = "md",
  variant = "dropzone",
  onChange,
  ref,
  renderFile,
}: FileUploadProps) {
  const [files, set, node] = useControl<File[], HTMLInputElement>(
      undefined,
      [],
      ref,
    ),
    [over, hover] = useState(false),
    [issue, warn] = useState("");
  const id = useId();
  const locked = disabled || loading;
  const reduced = useReducedMotion();
  const invalid = !!(issue || error);
  const folded = variant === "compact" || files.length > 0;
  const dragging = over && !locked;
  const gradient = variant === "gradient";
  const illustrated = !folded && (variant === "illustrated" || gradient);
  const action = browseLabel && !folded && !dragging && !loading;
  const caption = loading
    ? "Uploading…"
    : dragging
      ? "Release to select"
      : files.length && variant !== "compact"
        ? "Choose replacement"
        : label;
  const counts = new Map<string, number>();
  function update(next: File[]) {
    if (locked || !node.current) return;
    const valid = (f: File) =>
      !accept ||
      accept
        .toLowerCase()
        .split(",")
        .some((x) => {
          const a = x.trim();
          return a.startsWith(".")
            ? f.name.toLowerCase().endsWith(a)
            : a.endsWith("/*")
              ? f.type.startsWith(a.slice(0, -1))
              : f.type === a;
        });
    const msg =
      next.length > (multiple ? maxFiles : 1)
        ? "Too many files."
        : next.some((f) => !valid(f))
          ? "Unsupported file type."
          : next.some((f) => f.size > maxBytes)
            ? "File exceeds the size limit."
            : "";
    warn(msg);
    const data = new DataTransfer();
    for (const f of msg ? files : next) data.items.add(f);
    syncFiles(node.current, data.files);
    if (!msg) {
      set(next);
      onChange?.(next);
    }
  }
  return (
    <div
      className={ui.stack + " " + s.root}
      data-size={size}
      data-disabled={disabled}
      aria-busy={loading}
    >
      <label
        className={ui.box + " " + s.drop}
        data-variant={variant}
        data-over={dragging}
        data-folded={folded}
        data-invalid={invalid}
        data-busy={!!loading}
        onDragOver={(e) => {
          e.preventDefault();
          if (!locked && e.dataTransfer.types.includes("Files")) hover(true);
        }}
        onDragLeave={(e) => {
          if (!(
            e.relatedTarget instanceof Node &&
            e.currentTarget.contains(e.relatedTarget)
          ))
            hover(false);
        }}
        onDrop={(e) => {
          e.preventDefault();
          hover(false);
          if (e.dataTransfer.files.length)
            update(Array.from(e.dataTransfer.files));
        }}
      >
        {gradient && !folded && (
          <span aria-hidden className={smooth.clip + " " + s.halo} />
        )}
        <SmoothFace radius={folded ? 11 : gradient ? 15 : 16} />
        <input
          type="file"
          aria-label={
            action
              ? label + " " + browseLabel
              : caption === label
                ? label
                : label + ", " + caption
          }
          aria-invalid={!!(issue || error)}
          aria-describedby={
            invalid ? id : description ? id + "-description" : undefined
          }
          ref={node}
          name={name}
          disabled={locked}
          required={required}
          multiple={multiple}
          accept={accept}
          onChange={(e) => update(Array.from(e.target.files ?? []))}
        />

        {illustrated ? (
          <UploadIllustration
            gradient={gradient}
            busy={loading}
            invalid={invalid && !dragging}
          />
        ) : (
          <UploadTray
            busy={loading}
            filled={!!files.length && !dragging}
            invalid={invalid && !dragging}
          />
        )}
        <span className={s.copy}>
          <span className={s.caption} key={caption}>
            {caption}
          </span>
          {description && (
            <span className={s.description} id={id + "-description"}>
              {description}
            </span>
          )}
        </span>
        {browseLabel && !folded && (
          <span aria-hidden className={s.browse} data-hidden={!action}>
            <SmoothFace radius={9} />
            {browseLabel}
          </span>
        )}
      </label>
      <Feedback error={issue || error} gap={0}>
        {invalid && (
          <span id={id} role="alert" className={ui.error + " " + s.error}>
            {issue || error}
          </span>
        )}
      </Feedback>
      {files.length > 0 && (
        <span role="status" className={s.sr}>
          {files.length} {files.length === 1 ? "file" : "files"} selected
        </span>
      )}
      <div className={s.list}>
        <AnimatePresence initial={false}>
          {files.map((f, i) => {
            const id = JSON.stringify([f.name, f.lastModified, f.size]);
            const count = counts.get(id) ?? 0;
            counts.set(id, count + 1);
            return (
              <motion.div
                key={id + count}
                className={s.entry}
                initial={reduced ? false : { height: 0, opacity: 0, y: -7 }}
                animate={{ height: "auto", opacity: 1, y: 0 }}
                exit={{
                  height: 0,
                  opacity: 0,
                  y: reduced ? 0 : -4,
                  transition: { duration: reduced ? 0 : 0.14 },
                }}
                transition={
                  reduced
                    ? { duration: 0 }
                    : { ...presets.enter, height: presets.resize }
                }
              >
                <FileRow
                  file={f}
                  locked={locked}
                  remove={() => {
                    update(files.filter((_, j) => i !== j));
                    node.current?.focus();
                  }}
                >
                  {renderFile?.(f) ?? f.name}
                </FileRow>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </div>
  );
}
