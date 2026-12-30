"use client";
import { IconMorph } from "../../primitives/icon-morph/icon-morph";
import { useControl } from "../../foundation/use-control";
import { SmoothFace } from "../../foundation/smooth-face";
import ui from "../../foundation/surface.module.css";
import s from "../../foundation/editing.module.css";
import type { ControlSize } from "../../foundation/field";
import "../../foundation/tokens.css";
import { Suggestions, useSuggestions } from "../../foundation/suggestions";
import { FormField } from "../../primitives/form-field/form-field";
import { Button } from "../../primitives/button/button";
import { Input } from "../../primitives/input/input";
import { Kbd } from "../../primitives/kbd/kbd";
import { DropdownMenu } from "../../primitives/dropdown-menu/dropdown-menu";
import { Tooltip, TooltipGroup } from "../../primitives/tooltip/tooltip";
import {
  useCallback,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  useEffect,
  type ComponentPropsWithRef,
} from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  MoreHorizontalIcon,
  TextBoldIcon,
  TextItalicIcon,
  TextUnderlineIcon,
  TextStrikethroughIcon,
  Link01Icon,
  Undo02Icon,
  Redo02Icon,
  LeftToRightListBulletIcon,
  LeftToRightListNumberIcon,
  TextClearIcon,
} from "@hugeicons/core-free-icons";
import {
  editorMarkdown,
  markdownToEditor,
  editorUrl,
  sanitizeEditorHtml,
} from "./format";
import m from "./rich-text-editor.module.css";
export { editorMarkdown, markdownToEditor, sanitizeEditorHtml } from "./format";
const tools = [
  ["bold", "Bold", TextBoldIcon],
  ["italic", "Italic", TextItalicIcon],
  ["underline", "Underline", TextUnderlineIcon],
  ["strikeThrough", "Strikethrough", TextStrikethroughIcon],
  ["insertUnorderedList", "Bulleted list", LeftToRightListBulletIcon],
  ["insertOrderedList", "Numbered list", LeftToRightListNumberIcon],
  ["createLink", "Link", Link01Icon],
  ["removeFormat", "Clear formatting", TextClearIcon],
  ["undo", "Undo", Undo02Icon],
  ["redo", "Redo", Redo02Icon],
] as const;

const commandKeys: Record<string, string> = {
  bold: "Mod+B",
  italic: "Mod+I",
  underline: "Mod+U",
  createLink: "Mod+K",
  undo: "Mod+Z",
  redo: "Mod+Shift+Z",
};
function shortcutFor(command: string) {
  const keys = commandKeys[command];
  return keys && <Kbd size="sm" keys={keys} />;
}
const primary = new Set(["bold", "italic", "underline", "createLink"]);
const blockTypes = {
  p: "Text",
  h1: "Title",
  h2: "Heading",
  h3: "Subheading",
  blockquote: "Quote",
  pre: "Code",
};
const blocks = Object.entries(blockTypes).map(([value, label]) => ({
  value,
  label,
}));
const shortcuts: Record<string, string> = {
  "#": "h1",
  "##": "h2",
  "###": "h3",
  ">": "blockquote",
  "~~~": "pre",
};
export type EditorTool = (typeof tools)[number][0] | "block";
export type RichTextValue = {
  html: string;
  markdown: string;
  text: string;
  empty: boolean;
};
export type RichTextEditorProps = Omit<
  ComponentPropsWithRef<"div">,
  | "onChange"
  | "defaultValue"
  | "children"
  | "contentEditable"
  | "dangerouslySetInnerHTML"
> & {
  label: string;
  value?: string;
  defaultValue?: string;
  defaultMarkdown?: string;
  onChange?: (value: RichTextValue) => void;
  onHistoryChange?: (state: { canUndo: boolean; canRedo: boolean }) => void;
  toolbarMode?: "fixed" | "floating";
  toolbar?: boolean | readonly EditorTool[];
  placeholder?: string;
  readOnly?: boolean;
  disabled?: boolean;
  size?: ControlSize;
  name?: string;
  error?: string;
  description?: string;
  minHeight?: number;
  maxHeight?: number;
  showCount?: boolean;
  slashMenu?: boolean;
  markdownShortcuts?: boolean;
};
export function RichTextEditor({
  label,
  value,
  defaultValue = "",
  defaultMarkdown,
  onChange,
  onHistoryChange,
  toolbar = true,
  toolbarMode = "fixed",
  placeholder = "Start writing…",
  readOnly,
  disabled,
  size = "md",
  name,
  error,
  description,
  minHeight = 110,
  maxHeight = 340,
  showCount,
  slashMenu = true,
  markdownShortcuts = true,
  ref,
  className,
  onKeyDown,
  onInput,
  onPaste,
  onDrop,
  id,
  ...props
}: RichTextEditorProps) {
  const [html, set, node] = useControl<string, HTMLDivElement>(
    undefined,
    "",
    ref,
    { onReset: resetEditor },
  );
  const last = useRef<string | null>(null),
    range = useRef<Range | null>(null),
    [url, edit] = useState<string | null>(null),
    [warning, fail] = useState(false),
    [active, mark] = useState<string[]>([]),
    [block, tag] = useState("p"),
    [count, total] = useState(0),
    [commands, display] = useState(false);

  const portalOwner = useId();
  const outside = useRef(false);
  const [popup, expand] = useState<"block" | "more" | null>(null),
    [top, position] = useState<number | null>(null);
  const floating = toolbarMode === "floating",
    locked = readOnly || disabled;

  function resetEditor() {
    last.current = null;
    range.current = null;
    display(false);
    expand(null);
    edit(null);
    fail(false);
    mark([]);
    tag("p");
    position(null);
    loadDocument();
  }
  const loadDocument = useCallback(() => {
    const el = node.current;
    if (
      !el ||
      (last.current !== null && (value === undefined || value === last.current))
    )
      return;
    const next = sanitizeEditorHtml(
      value ??
        (defaultMarkdown !== undefined
          ? markdownToEditor(defaultMarkdown)
          : defaultValue),
    );
    if (next !== sanitizeEditorHtml(el.innerHTML)) {
      const fragment = document.createElement("template");
      fragment.innerHTML = next;
      el.replaceChildren(fragment.content);
    }
    last.current = next;
    set(next);
    total(el.innerText.length);
  }, [value, defaultValue, defaultMarkdown, node, set]);
  useLayoutEffect(loadDocument, [loadDocument]);
  useEffect(() => {
    function inspect() {
      // A portaled toolbar menu temporarily owns focus. Keep the last
      // editor selection until a command has been applied or dismissed.
      if (document.activeElement !== node.current) return;
      const selection = document.getSelection();
      if (
        !selection?.rangeCount ||
        !node.current?.contains(selection.anchorNode) ||
        !node.current.contains(selection.focusNode)
      )
        return;
      range.current = selection.getRangeAt(0).cloneRange();
      if (floating) {
        const rect = range.current.getBoundingClientRect();
        const frame = node.current.parentElement!.getBoundingClientRect();
        position(
          selection.isCollapsed ? null : Math.max(0, rect.top - frame.top - 8),
        );
      }
      mark(
        tools.map((t) => t[0]).filter((cmd) => document.queryCommandState(cmd)),
      );
      tag(document.queryCommandValue("formatBlock").toLowerCase() || "p");
    }
    const el = node.current;
    document.addEventListener("selectionchange", inspect);
    if (floating) el?.addEventListener("scroll", inspect);
    return () => {
      document.removeEventListener("selectionchange", inspect);
      el?.removeEventListener("scroll", inspect);
    };
  }, [node, floating]);
  function emit() {
    const el = node.current!,
      clean = sanitizeEditorHtml(el.innerHTML),
      text = el.innerText;
    if (clean === last.current) return;
    last.current = clean;
    total(text.length);
    set(clean);
    onChange?.({
      text,
      empty: !text.trim() && !clean.includes("<hr>"),
      html: clean,
      markdown: editorMarkdown(clean),
    });
    onHistoryChange?.({
      canUndo: document.queryCommandEnabled("undo"),
      canRedo: document.queryCommandEnabled("redo"),
    });
  }
  function restore() {
    const el = node.current!,
      r = range.current;
    el.focus();
    if (r && el.contains(r.commonAncestorContainer)) {
      const sel = document.getSelection();
      sel?.removeAllRanges();
      sel?.addRange(r);
    }
  }
  function applyLink() {
    if (url === null) return;
    const target = editorUrl(url);
    if (!target) {
      fail(true);
      return;
    }
    run("createLink", target);
    edit(null);
  }
  function run(cmd: string, arg?: string) {
    if (locked) return;
    // selectionchange may still be queued after Select All or a pointer drag.
    const selection = document.getSelection();
    if (
      selection?.rangeCount &&
      document.activeElement === node.current &&
      node.current?.contains(selection.anchorNode) &&
      node.current.contains(selection.focusNode)
    ) {
      range.current = selection.getRangeAt(0).cloneRange();
    }
    restore();
    if (cmd === "createLink" && arg === undefined) {
      const link = range.current?.startContainer.parentElement?.closest("a");
      edit(link?.getAttribute("href") ?? "");
      fail(false);
      return;
    }
    document.execCommand(cmd, false, arg);
    emit();
    mark(
      tools.map((t) => t[0]).filter((key) => document.queryCommandState(key)),
    );
  }

  function applyBlock(type: string) {
    display(false);
    run("formatBlock", type);
    tag(type);
  }
  const menu = useSuggestions(blocks, (item) => applyBlock(item.value));
  // Only intercept a fresh line. Slash and space inside a sentence are ordinary input.
  function blockKey(e: React.KeyboardEvent<HTMLDivElement>) {
    if (locked || e.defaultPrevented || e.nativeEvent.isComposing) return;
    if (commands) {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        display(false);
        return;
      }
      menu.key(e, true);
      if (
        !e.defaultPrevented &&
        !["Shift", "Control", "Meta", "Alt"].includes(e.key)
      ) {
        display(false);
        if (e.key.length === 1 && !e.metaKey && !e.ctrlKey && !e.altKey) {
          document.execCommand("insertText", false, "/");
        }
      }
      return;
    }
    if (
      !((slashMenu && e.key === "/") || (markdownShortcuts && e.key === " ")) ||
      e.altKey ||
      e.ctrlKey ||
      e.metaKey
    )
      return;
    const sel = document.getSelection();
    if (!sel?.rangeCount || !sel.isCollapsed) return;
    const r = sel.getRangeAt(0),
      anchor = r.startContainer;
    if (!node.current?.contains(anchor)) return;
    const parent =
      anchor.nodeType === Node.TEXT_NODE
        ? anchor.parentElement
        : (anchor as HTMLElement);
    if (!parent || parent.closest("pre,code,a")) return;
    const before = r.cloneRange();
    before.selectNodeContents(parent);
    before.setEnd(anchor, r.startOffset);
    const prefix = before.toString();
    if (e.key === "/" && !prefix) {
      e.preventDefault();
      range.current = r.cloneRange();
      menu.set(undefined);
      display(true);
      return;
    }
    const type = shortcuts[prefix];
    if (e.key !== " " || !type) return;
    e.preventDefault();
    sel.removeAllRanges();
    sel.addRange(before);
    document.execCommand("delete");
    range.current = sel.rangeCount ? sel.getRangeAt(0).cloneRange() : null;
    applyBlock(type);
  }
  const include = (cmd: EditorTool) =>
    toolbar === true || (!!toolbar && toolbar.includes(cmd));
  const extras = tools.filter(([cmd]) => include(cmd) && !primary.has(cmd));
  function menuProps(kind: "block" | "more") {
    return {
      "data-editor-menu": portalOwner,
      modal: false,
      size: "sm" as const,
      open: popup === kind,
      onOpenChange: (open: boolean) => {
        if (open) outside.current = false;
        expand(open ? kind : null);
      },
      onInteractOutside: () => {
        outside.current = true;
      },
      onCloseAutoFocus: (e: Event) => {
        if (outside.current || !node.current) return;
        e.preventDefault();
        if (document.activeElement !== node.current) restore();
      },
    };
  }
  return (
    <FormField
      id={id}
      label={label}
      size={size}
      description={description}
      error={error}
      count={showCount ? count : undefined}
    >
      {(control) => (
        <div
          className={[s.surface, m.editor].join(" ")}
          data-invalid={!!error}
          data-disabled={disabled}
          data-floating={floating}
          onBlur={(e) => {
            const next = e.relatedTarget;
            if (
              e.currentTarget.contains(next) ||
              next
                ?.closest("[data-editor-menu]")
                ?.getAttribute("data-editor-menu") === portalOwner ||
              (!next && popup)
            )
              return;
            position(null);
            expand(null);
          }}
        >
          <SmoothFace />
          {!readOnly &&
            toolbar &&
            (!floating || top !== null) &&
            url === null && (
              <div
                role="group"
                aria-label="Formatting"
                className={m.toolbar}
                style={floating ? { top: top ?? 0 } : undefined}
                onKeyDown={(e) => {
                  if (e.key === "Escape" && !popup && !e.defaultPrevented) {
                    e.preventDefault();
                    e.stopPropagation();
                    expand(null);
                    restore();
                    position(null);
                  }
                }}
              >
                {floating && <SmoothFace />}
                <TooltipGroup>
                  {include("block") && (
                    <Tooltip
                      content="Paragraph style"
                      disabled={!!popup || disabled}
                      size="sm"
                    >
                      <span className={m.style}>
                        <DropdownMenu
                          {...menuProps("block")}
                          className={m.blocks}
                          items={[
                            {
                              type: "radio",
                              id: "paragraph",
                              value: block,
                              options: blocks.map(({ value, label }) => ({
                                id: value,
                                label,
                              })),
                              onChange: applyBlock,
                            },
                          ]}
                        >
                          <Button
                            variant="ghost"
                            size="sm"
                            aria-label="Paragraph style"
                            disabled={disabled}
                            onMouseDown={(e) => e.preventDefault()}
                          >
                            <span className={s.clip}>
                              {blocks.find((item) => item.value === block)
                                ?.label ?? blockTypes.p}
                            </span>
                            <IconMorph
                              name="chevron"
                              active={false}
                              size={13}
                              data-disclosure=""
                            />
                          </Button>
                        </DropdownMenu>
                      </span>
                    </Tooltip>
                  )}
                  {tools.map(
                    ([cmd, title, icon]) =>
                      include(cmd) && (
                        <Tooltip
                          key={cmd}
                          content={title}
                          size="sm"
                          shortcut={shortcutFor(cmd)}
                          disabled={!!popup || disabled}
                        >
                          <Button
                            data-command={cmd}
                            data-extra={!primary.has(cmd)}
                            aria-label={title}
                            iconOnly
                            disabled={disabled}
                            aria-pressed={
                              [
                                "undo",
                                "redo",
                                "createLink",
                                "removeFormat",
                              ].includes(cmd)
                                ? undefined
                                : active.includes(cmd)
                            }
                            variant={active.includes(cmd) ? "soft" : "ghost"}
                            size="sm"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => run(cmd)}
                          >
                            <HugeiconsIcon icon={icon} />
                          </Button>
                        </Tooltip>
                      ),
                  )}
                  {extras.length > 0 && (
                    <Tooltip
                      content="More formatting"
                      disabled={!!popup || disabled}
                      size="sm"
                    >
                      <span className={m.more}>
                        <DropdownMenu
                          {...menuProps("more")}
                          align="end"
                          items={extras.map(([cmd, label, icon]) => ({
                            id: cmd,
                            label,
                            icon: <HugeiconsIcon icon={icon} aria-hidden />,
                            shortcut: shortcutFor(cmd),
                            onSelect: () => run(cmd),
                          }))}
                        >
                          <Button
                            aria-label="More formatting"
                            iconOnly
                            variant={popup === "more" ? "soft" : "ghost"}
                            disabled={disabled}
                            size="sm"
                            onMouseDown={(e) => e.preventDefault()}
                          >
                            <HugeiconsIcon icon={MoreHorizontalIcon} />
                          </Button>
                        </DropdownMenu>
                      </span>
                    </Tooltip>
                  )}
                </TooltipGroup>
              </div>
            )}
          {url != null && (
            <div className={[s.buttons, m.link, s.swap].join(" ")}>
              <HugeiconsIcon icon={Link01Icon} size={15} aria-hidden />
              <Input
                size="sm"
                variant="soft"
                autoFocus
                aria-invalid={warning}
                aria-label="Link URL"
                placeholder="https://"
                value={url}
                onChange={(e) => {
                  edit(e.target.value);
                  fail(false);
                }}
                onKeyDown={(e) => {
                  if (e.nativeEvent.isComposing) return;
                  if (e.key === "Enter") {
                    e.preventDefault();
                    applyLink();
                  }
                  if (e.key === "Escape") {
                    e.preventDefault();
                    e.stopPropagation();
                    edit(null);
                    restore();
                  }
                }}
              />
              <Button size="sm" onClick={applyLink}>
                Apply
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  run("unlink");
                  edit(null);
                }}
              >
                Unlink
              </Button>
              {warning && (
                <span className={ui.error} role="alert">
                  Check the URL.
                </span>
              )}
            </div>
          )}
          <div
            data-nook-scroll=""
            {...props}
            id={control.id}
            aria-describedby={control["aria-describedby"]}
            role="textbox"
            aria-label={label}
            aria-invalid={!!error}
            aria-readonly={!!readOnly}
            aria-disabled={!!disabled}
            aria-multiline="true"
            {...(commands ? menu.attrs : {})}
            onBlur={(e) => {
              props.onBlur?.(e);
              display(false);
            }}
            tabIndex={disabled ? -1 : 0}
            data-placeholder={placeholder}
            className={[m.body, className].join(" ")}
            style={{ minHeight, maxHeight, ...props.style }}
            contentEditable={!locked}
            ref={node}
            onKeyDown={(e) => {
              onKeyDown?.(e);
              blockKey(e);
              if (
                !e.defaultPrevented &&
                (e.metaKey || e.ctrlKey) &&
                e.key.toLowerCase() === "k"
              ) {
                e.preventDefault();
                e.stopPropagation();
                run("createLink");
              }
            }}
            onInput={(e) => {
              onInput?.(e);
              emit();
            }}
            onDrop={(e) => {
              onDrop?.(e);
              e.preventDefault();
            }}
            onPaste={(e) => {
              onPaste?.(e);
              if (!e.defaultPrevented && !locked) {
                e.preventDefault();
                document.execCommand(
                  "insertText",
                  false,
                  e.clipboardData.getData("text/plain"),
                );
                emit();
              }
            }}
          />
          {commands && !locked && (
            <div className={[m.commands, s.surface].join(" ")}>
              <SmoothFace />
              <Suggestions menu={menu} label="Block style" />
            </div>
          )}
          {name && (
            <input type="hidden" name={name} value={html} disabled={disabled} />
          )}
        </div>
      )}
    </FormField>
  );
}
