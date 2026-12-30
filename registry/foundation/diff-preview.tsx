"use client";
import type { ComponentPropsWithRef } from "react";
import type { CodeToken } from "./syntax";
import syntax from "./syntax.module.css";
import s from "./diff-preview.module.css";

export type DiffLine = {
  type: "context" | "remove" | "add";
  text: string;
};
export type DiffHighlighter = (source: string, file: string) => CodeToken[][];
// Highlight the two complete sources once. Context folds and review decisions
// can then reuse the same tokens, including lines inside multiline strings.
export function diffTokens(
  highlight: DiffHighlighter | undefined,
  file: string,
  source:
    | { before: string; after: string }
    | { lines: readonly DiffLine[]; startLine?: number },
) {
  if (!highlight) return;
  if ("before" in source)
    return {
      original: highlight(source.before, file),
      proposed: highlight(source.after, file),
      offset: 1,
    };
  const side = (skip: "add" | "remove") =>
    source.lines
      .filter((line) => line.type !== skip)
      .map((line) => line.text)
      .join("\n");
  return {
    original: highlight(side("add"), file),
    proposed: highlight(side("remove"), file),
    offset: source.startLine ?? 1,
  };
}

export type DiffPreviewProps = Omit<
  ComponentPropsWithRef<"code">,
  "children"
> & {
  lines: readonly DiffLine[];
  startLine?: number;
  newStartLine?: number;
  variant?: "compact" | "review";
  tokens?: ReturnType<typeof diffTokens>;
};

/** Read-only source rows. Decisions, folding and scroll areas belong to the host. */
export function DiffPreview({
  lines,
  startLine = 1,
  newStartLine = startLine,
  variant = "review",
  tokens,
  className,
  ...props
}: DiffPreviewProps) {
  const compact = variant === "compact";
  let old = startLine,
    next = newStartLine;
  return (
    <code
      dir="ltr"
      {...props}
      data-diff-preview={variant}
      className={[syntax.source, s.preview, className]
        .filter(Boolean)
        .join(" ")}
    >
      {lines.map(({ type, text }, i) => {
        const added = type === "add",
          removed = type === "remove";
        const oldNumber = added ? null : old++;
        const newNumber = removed ? null : next++;
        const number = newNumber ?? oldNumber!;
        const parts =
          tokens &&
          (removed ? tokens.original : tokens.proposed)[number - tokens.offset];
        // An optional formatter may color the source, never change its text.
        const matches =
          parts?.length && parts.map((part) => part.text).join("") === text;
        return (
          <span
            key={i}
            className={s.line}
            data-change={type}
            data-kind={added ? "new" : removed ? "old" : "same"}
          >
            <span className={s.gutter} aria-hidden>
              {compact ? number : (oldNumber ?? "+")}
            </span>
            <span className={s.gutter} aria-hidden>
              {removed ? "−" : compact ? (added ? "+" : "") : newNumber}
            </span>
            <span className={s.text}>
              {matches
                ? parts.map(({ kind, text }, j) =>
                    kind ? (
                      <span key={j} data-token={kind}>
                        {text}
                      </span>
                    ) : (
                      text
                    ),
                  )
                : text || " "}
            </span>
          </span>
        );
      })}
    </code>
  );
}
