"use client";
import { IconMorph } from "../../primitives/icon-morph/icon-morph";
import { common, createLowlight } from "lowlight";
import syntax from "../../foundation/syntax.module.css";
import { codeLines, highlightSource } from "../../foundation/syntax";
import {
  useMemo,
  useId,
  type ComponentPropsWithRef,
  type ReactNode,
} from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { FileCodeIcon } from "@hugeicons/core-free-icons";
import { CopyButton } from "../../components/copy-button/copy-button";
import { Button } from "../../primitives/button/button";
import { SmoothFace } from "../../foundation/smooth-face";
import type { ControlSize } from "../../foundation/field";
import {
  useLineLimit,
  useValue,
  ContentNotice,
  type ContentState,
} from "../../foundation/content";
import ui from "../../foundation/surface.module.css";
import s from "./code-block.module.css";

export type CodeBlockProps = Omit<ComponentPropsWithRef<"div">, "children"> &
  ContentState & {
    code: string;
    filename?: string;
    language?: string;
    size?: ControlSize;
    variant?: "outline" | "soft" | "plain";
    wrap?: boolean;
    tabSize?: number;
    maxHeight?: number | string;
    maxLines?: number;
    expanded?: boolean;
    defaultExpanded?: boolean;
    onExpandedChange?: (value: boolean) => void;
    lineNumbers?: boolean;
    startLine?: number;
    highlight?: readonly number[];
    copyable?: boolean;
    writeText?: (text: string) => Promise<void>;
    renderLine?: (line: string, number: number) => ReactNode;
  };

const grammars = createLowlight(common);

export function CodeBlock({
  code,
  filename,
  language,
  variant = "outline",
  size = "md",
  wrap,
  tabSize = 2,
  maxHeight,
  maxLines,
  expanded,
  defaultExpanded = false,
  onExpandedChange,
  lineNumbers = true,
  startLine = 1,
  highlight = [],
  copyable = true,
  writeText,
  renderLine,
  loading,
  error,
  onRetry,
  emptyMessage = "No code",
  className = "",
  ...props
}: CodeBlockProps) {
  const id = useId(),
    [open, change] = useValue(expanded, defaultExpanded, onExpandedChange);
  const busy = !!(loading || error || !code);
  const { body, heights } = useLineLimit(busy ? undefined : maxLines);
  const highlighted = useMemo(() => {
    const result = highlightSource(
      grammars,
      code,
      renderLine || busy ? "text" : language,
      filename,
    );
    return {
      label: renderLine ? language || "text" : result.language,
      lines: codeLines(result.tokens),
    };
  }, [code, language, filename, renderLine, busy]);
  const { label, lines } = highlighted,
    digits = String(startLine + lines.length - 1).length;
  return (
    <div
      {...props}
      className={[ui.box, s.frame, className].join(" ")}
      data-size={size}
      data-variant={variant}
      aria-busy={loading}
    >
      {variant !== "plain" && <SmoothFace />}
      {busy ? (
        <ContentNotice {...{ loading, error, onRetry, emptyMessage }} />
      ) : (
        <>
          <div className={s.head}>
            <HugeiconsIcon icon={FileCodeIcon} size={16} aria-hidden />
            <strong>{filename || label}</strong>
            {filename && <small>{label}</small>}
            {copyable && (
              <CopyButton
                value={code}
                label="Copy code"
                writeText={writeText}
                size="sm"
                iconOnly
                variant="ghost"
              />
            )}
          </div>
          <div
            data-nook-scroll=""
            role="region"
            aria-label={filename || label + " source"}
            tabIndex={0}
            dir="ltr"
            id={id}
            className={s.scroll}
            style={{
              maxHeight,
              tabSize,
              overflowY: maxHeight != null ? "auto" : "hidden",
              height: heights
                ? open
                  ? heights.full
                  : heights.short
                : undefined,
            }}
          >
            <div
              ref={body}
              className={s.code + " " + syntax.source}
              data-wrap={wrap}
            >
              {lines.map((parts, i) => {
                const n = i + startLine;
                return (
                  <div
                    key={i}
                    className={s.line}
                    data-highlight={highlight.includes(n)}
                  >
                    {lineNumbers && (
                      <span aria-hidden style={{ minWidth: digits + "ch" }}>
                        {n}
                      </span>
                    )}
                    <code>
                      {!parts.length
                        ? "\n"
                        : renderLine
                          ? renderLine(
                              parts.map((part) => part.text).join(""),
                              n,
                            )
                          : parts.map(({ text, kind }, j) =>
                              kind ? (
                                <span key={j} data-token={kind}>
                                  {text}
                                </span>
                              ) : (
                                text
                              ),
                            )}
                    </code>
                  </div>
                );
              })}
            </div>
          </div>
          {heights && (
            <Button
              className={s.more}
              size="sm"
              variant="ghost"
              aria-expanded={open}
              aria-controls={id}
              onClick={() => change(!open)}
            >
              {open ? "Show less" : "Show all " + lines.length + " lines"}
              <IconMorph name="chevron" active={open} size="button" />
            </Button>
          )}
        </>
      )}
    </div>
  );
}
