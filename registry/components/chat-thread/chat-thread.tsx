"use client";
import {
  useId,
  useState,
  useRef,
  useLayoutEffect,
  type ComponentPropsWithRef,
  type ReactNode,
} from "react";
import { motion } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Attachment01Icon,
  ArrowUp02Icon,
  ArrowDown02Icon,
  Cancel01Icon,
  TickDouble02Icon,
  Tick02Icon,
  Clock01Icon,
  SmilePlusIcon,
  SmileIcon,
} from "@hugeicons/core-free-icons";
import { Avatar } from "../../primitives/avatar/avatar";
import { Button } from "../../primitives/button/button";
import { AnimatedCounter } from "../../primitives/animated-counter/animated-counter";
import { ReactionPicker } from "../../primitives/dropdown-menu/reaction-picker";
import { Tooltip } from "../../primitives/tooltip/tooltip";
import { Textarea } from "../../primitives/textarea/textarea";
import {
  useValue,
  ContentNotice,
  useRetryFocus,
  type ContentState,
} from "../../foundation/content";
import { useTask } from "../../foundation/use-task";
import { useReducedMotion, transitionFor } from "../../foundation/motion";
import { SmoothFace } from "../../foundation/smooth-face";
import type { ControlSize } from "../../foundation/field";
import ui from "../../foundation/surface.module.css";
import s from "./chat-thread.module.css";

export type ChatEmoji = { emoji: string; label: string };
const defaultEmoji: readonly ChatEmoji[] = [
  { emoji: "👍", label: "Thumbs up" },
  { emoji: "❤️", label: "Heart" },
  { emoji: "😂", label: "Laugh" },
  { emoji: "🎉", label: "Celebrate" },
  { emoji: "👀", label: "Eyes" },
  { emoji: "🙌", label: "Raised hands" },
];

const delivery = {
  sending: [Clock01Icon, "Sending"],
  sent: [Tick02Icon, "Sent"],
  delivered: [TickDouble02Icon, "Delivered"],
  read: [TickDouble02Icon, "Read"],
} as const;

export type ChatMessage = {
  id: string;
  author: string;
  mine?: boolean;
  text: string;
  time?: string;
  avatar?: string;
  attachments?: readonly ReactNode[];
  status?: "sending" | "sent" | "delivered" | "read" | "failed";
  reactions?: readonly { label: string; count: number; mine?: boolean }[];
};
export type ChatDraft = { text: string; files: readonly File[] };
export type ChatThreadProps = Omit<
  ComponentPropsWithRef<"div">,
  "children" | "onChange" | "defaultValue"
> &
  ContentState & {
    messages?: readonly ChatMessage[];
    defaultMessages?: readonly ChatMessage[];
    onChange?: (messages: ChatMessage[]) => void;
    draft?: string;
    defaultDraft?: string;
    onDraftChange?: (draft: string) => void;
    onSend?: (draft: ChatDraft) => void | Promise<void>;
    onRetryMessage?: (id: string) => void;
    onReact?: (id: string, label: string) => void;
    renderMessage?: (message: ChatMessage) => ReactNode;
    allowAttachments?: boolean;
    allowReactions?: boolean;
    allowEmoji?: boolean;
    emojiOptions?: readonly ChatEmoji[];
    accept?: string;
    typing?: ReactNode;
    composer?: boolean;
    disabled?: boolean;
    readOnly?: boolean;
    size?: ControlSize;
    variant?: "bubbles" | "transcript";
    placeholder?: string;
    maxHeight?: number | string;
    selfLabel?: string;
    logLabel?: string;
  };
export function ChatThread({
  messages,
  defaultMessages = [],
  onChange,
  draft,
  defaultDraft = "",
  onDraftChange,
  onSend,
  onReact,
  onRetryMessage,
  renderMessage,
  allowAttachments,
  allowReactions = true,
  allowEmoji = true,
  emojiOptions = defaultEmoji,
  accept,
  typing,
  composer = true,
  disabled,
  readOnly,
  size = "md",
  variant = "bubbles",
  placeholder = "Write a message…",
  maxHeight = 336,
  selfLabel = "You",
  logLabel = "Conversation",
  loading,
  error,
  onRetry,
  emptyMessage = "Start the conversation",
  className = "",
  ...props
}: ChatThreadProps) {
  const [list, change] = useValue<readonly ChatMessage[]>(
    messages,
    defaultMessages,
    (next) => onChange?.([...next]),
  );
  const [text, edit] = useValue(draft, defaultDraft, onDraftChange);
  const [files, attach] = useState<{ id: number; file: File }[]>([]);
  const [reactionFor, setReactionFor] = useState<string | null>(null);
  const caret = useRef<number | null>(null);
  const [away, setAway] = useState(false);
  const { phase, run } = useTask();
  const reduced = useReducedMotion(),
    pending = phase === "pending",
    locked = !!disabled || !!readOnly || pending || !!loading || !!error;
  const { retry, focusOnRecovery } = useRetryFocus(onRetry);
  const log = useRef<HTMLDivElement>(null),
    content = useRef<HTMLDivElement>(null),
    upload = useRef<HTMLInputElement>(null),
    input = useRef<HTMLTextAreaElement>(null);
  const pinned = useRef(true),
    seq = useRef(0),
    uid = useId();
  // Preserve incoming messages and external draft edits while a send is pending.
  const live = useRef({ list, change, edit, text });
  useLayoutEffect(() => {
    if (!loading && !error) focusOnRecovery(log.current);
  }, [loading, error, focusOnRecovery]);
  useLayoutEffect(() => {
    live.current = { list, change, edit, text };
  });
  function latest() {
    const el = log.current;
    if (!el) return;
    pinned.current = true;
    el.focus({ preventScroll: true });
    setAway(false);
    el.scrollTo({
      top: el.scrollHeight,
      behavior: reduced ? "instant" : "smooth",
    });
  }
  useLayoutEffect(() => {
    const el = log.current,
      body = content.current;
    if (!el || !body) return;
    const follow = () => {
      if (pinned.current) el.scrollTop = el.scrollHeight;
    };
    follow();
    const observer = new ResizeObserver(follow);
    observer.observe(body);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const interactive =
    allowReactions &&
    !disabled &&
    !readOnly &&
    (!messages || !!onChange || !!onReact);
  const choices = emojiOptions.map(({ emoji, label }) => ({
    id: emoji,
    icon: emoji,
    label,
  }));
  function insertEmoji(emoji: string) {
    const field = input.current;
    if (locked || !field) return;
    const { selectionStart: start, selectionEnd: end } = field;
    caret.current = start + emoji.length;
    edit(text.slice(0, start) + emoji + text.slice(end));
  }
  function toggleReaction(message: ChatMessage, label: string) {
    if (!interactive) return;
    const current = message.reactions ?? [];
    const previous = current.find((r) => r.label === label);
    const reactions = previous
      ? current
          .map((r) =>
            r !== previous
              ? r
              : {
                  label,
                  count: r.count + (r.mine ? -1 : 1),
                  mine: !r.mine,
                },
          )
          .filter((r) => r.count > 0)
      : [...current, { label, count: 1, mine: true }];
    if (!messages || onChange)
      change(list.map((m) => (m.id === message.id ? { ...m, reactions } : m)));
    onReact?.(message.id, label);
  }
  function send() {
    if (locked || (!text.trim() && !files.length)) return;
    const next = { text: text.trim(), files: files.map((entry) => entry.file) };
    void run(
      () => onSend?.(next),
      () => {
        const latest = live.current;
        if (!messages || onChange)
          latest.change([
            ...latest.list,
            {
              id: uid + "-" + ++seq.current,
              author: selfLabel,
              mine: true,
              text: next.text,
              attachments: next.files.map((f) => f.name),
              status: "sent",
            },
          ]);
        if (latest.text === text) latest.edit("");
        attach([]);
        pinned.current = true;
        if (
          input.current
            ?.closest("[data-mode]")
            ?.contains(document.activeElement)
        )
          input.current?.focus({ preventScroll: true });
      },
    );
  }
  return (
    <div
      {...props}
      className={[ui.box, s.frame, className].join(" ")}
      data-size={size}
      data-mode={variant}
      aria-busy={loading}
    >
      <SmoothFace />
      <div className={s.wrapper}>
        <div
          data-nook-scroll=""
          className={s.log}
          role="log"
          tabIndex={0}
          aria-label={logLabel}
          ref={log}
          style={{ maxHeight }}
          onScroll={(e) => {
            const el = e.currentTarget;
            pinned.current =
              el.scrollHeight - el.scrollTop - el.clientHeight < 22;
            setAway(!pinned.current);
          }}
        >
          <div ref={content} className={s.messages}>
            {loading || error || !list.length ? (
              <ContentNotice
                {...{ loading, error, onRetry: retry, emptyMessage }}
                retryRef={focusOnRecovery}
              />
            ) : (
              list.map((m, i) => {
                const own = !!m.mine,
                  grouped =
                    i > 0 &&
                    list[i - 1]?.author === m.author &&
                    !!list[i - 1]?.mine === own;
                return (
                  <motion.div
                    key={m.id}
                    className={s.message}
                    data-own={own}
                    data-group={grouped}
                    initial={reduced ? false : { opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={transitionFor("toggle", reduced)}
                  >
                    {(!own || variant === "transcript") && (
                      <span>
                        {!grouped && (
                          <Avatar
                            size={size === "sm" ? 22 : 26}
                            name={m.author}
                            src={m.avatar}
                          />
                        )}
                      </span>
                    )}
                    <div className={s.body}>
                      {!grouped && (!own || variant === "transcript") && (
                        <strong>{m.author}</strong>
                      )}
                      <div className={s.line}>
                        <div className={s.bubble}>
                          <SmoothFace radius={14} />
                          {renderMessage ? renderMessage(m) : m.text}
                          {m.attachments?.map((a, j) => (
                            <div className={s.attachment} key={j}>
                              <HugeiconsIcon
                                icon={Attachment01Icon}
                                size={14}
                                aria-hidden
                              />
                              {a}
                            </div>
                          ))}
                        </div>
                        {interactive && choices.length > 0 && (
                          <ReactionPicker
                            label="Add reaction"
                            size="sm"
                            open={reactionFor === m.id}
                            onOpenChange={(open) =>
                              setReactionFor(open ? m.id : null)
                            }
                            options={choices.map((choice) => ({
                              ...choice,
                              checked: !!m.reactions?.some(
                                (r) => r.label === choice.id && r.mine,
                              ),
                            }))}
                            onPick={(emoji) => {
                              toggleReaction(m, emoji);
                              setReactionFor(null);
                            }}
                          >
                            <Button
                              size="sm"
                              iconOnly
                              variant="ghost"
                              className={s.react}
                              aria-label={
                                "React to " +
                                m.author +
                                (m.time ? " at " + m.time : "")
                              }
                            >
                              <HugeiconsIcon aria-hidden icon={SmilePlusIcon} />
                            </Button>
                          </ReactionPicker>
                        )}
                      </div>
                      {!!m.reactions?.length && (
                        <div
                          className={s.row}
                          role="group"
                          aria-label="Reactions"
                        >
                          {m.reactions.map((r) => {
                            const name =
                              choices.find((o) => o.id === r.label)?.label ??
                              r.label;
                            const content = (
                              <>
                                <span aria-hidden>{r.label}</span>
                                <AnimatedCounter
                                  className={s.count}
                                  aria-hidden
                                  value={r.count}
                                  animateOnView={false}
                                />
                              </>
                            );
                            const label = name + ", " + r.count;
                            return interactive ? (
                              <Tooltip key={r.label} content={name}>
                                <Button
                                  size="sm"
                                  className={s.reaction}
                                  variant={r.mine ? "soft" : "secondary"}
                                  aria-label={label}
                                  aria-pressed={!!r.mine}
                                  onClick={(event) => {
                                    if (r.mine && r.count === 1) {
                                      const parent =
                                        event.currentTarget.closest(
                                          "[data-group]",
                                        );
                                      const trigger =
                                        parent?.querySelector<HTMLButtonElement>(
                                          '[aria-haspopup="menu"]',
                                        );
                                      (trigger ?? log.current)?.focus({
                                        preventScroll: true,
                                      });
                                    }
                                    toggleReaction(m, r.label);
                                  }}
                                >
                                  {content}
                                </Button>
                              </Tooltip>
                            ) : (
                              <span
                                key={r.label}
                                role="img"
                                aria-label={label}
                                className={s.static}
                              >
                                {content}
                              </span>
                            );
                          })}
                        </div>
                      )}
                      {(m.time || m.status) && (
                        <div className={s.meta}>
                          {m.time}
                          {m.status === "failed" ? (
                            <span role="alert">
                              Not delivered{" "}
                              {onRetryMessage && (
                                <Button
                                  variant="destructiveSoft"
                                  disabled={disabled || readOnly}
                                  size="sm"
                                  onClick={() => onRetryMessage(m.id)}
                                >
                                  Retry
                                </Button>
                              )}
                            </span>
                          ) : m.status ? (
                            <span
                              className={s.delivery}
                              data-status={m.status}
                              key={m.status}
                              role="img"
                              aria-label={delivery[m.status][1]}
                            >
                              <HugeiconsIcon
                                icon={delivery[m.status][0]}
                                size={15}
                                strokeWidth={2}
                                aria-hidden
                              />
                              <span aria-hidden>{delivery[m.status][1]}</span>
                            </span>
                          ) : null}
                        </div>
                      )}
                    </div>
                  </motion.div>
                );
              })
            )}
            {typing && !loading && !error && (
              <div className={s.typing} role="status">
                {typing}
              </div>
            )}
          </div>
        </div>
        {away && (
          <Button
            className={s.latest}
            size="sm"
            variant="secondary"
            onClick={latest}
          >
            <HugeiconsIcon icon={ArrowDown02Icon} aria-hidden />
            Latest
          </Button>
        )}
      </div>
      {composer && (
        <>
          <div className={s.composer}>
            {!!files.length && (
              <div className={s.row}>
                {files.map(({ file: f, id }, i) => (
                  <Button
                    key={id}
                    size="sm"
                    variant="soft"
                    disabled={locked}
                    aria-label={"Remove " + f.name}
                    onClick={(event) => {
                      // Move focus before removing the active button. Use the
                      // next file, previous file, or composer in that order.
                      const current = event.currentTarget;
                      const adjacent =
                        current.nextElementSibling ??
                        current.previousElementSibling;
                      const target =
                        adjacent instanceof HTMLElement
                          ? adjacent
                          : input.current;
                      target?.focus({ preventScroll: true });
                      attach(files.filter((_, k) => k !== i));
                    }}
                  >
                    <span className={s.file}>{f.name}</span>
                    <HugeiconsIcon icon={Cancel01Icon} aria-hidden />
                  </Button>
                ))}
              </div>
            )}
            {phase === "error" && (
              <div role="alert" className={s.error}>
                Couldn’t send. Try again.
              </div>
            )}
            <div className={s.inputRow}>
              <SmoothFace radius={13} />
              {allowAttachments && (
                <>
                  <input
                    type="file"
                    hidden
                    ref={upload}
                    multiple
                    accept={accept}
                    onChange={(e) => {
                      attach([
                        ...files,
                        ...Array.from(e.target.files ?? [], (file) => ({
                          file,
                          id: ++seq.current,
                        })),
                      ]);
                      e.target.value = "";
                    }}
                  />
                  <Button
                    iconOnly
                    size="sm"
                    variant="ghost"
                    aria-label="Attach files"
                    disabled={locked}
                    onClick={() => upload.current?.click()}
                  >
                    <HugeiconsIcon icon={Attachment01Icon} aria-hidden />
                  </Button>
                </>
              )}
              <Textarea
                ref={input}
                aria-label="Message"
                className={s.messageInput}
                style={{ minHeight: 32, maxHeight: "calc(4lh + 12px)" }}
                value={text}
                placeholder={placeholder}
                size={size}
                disabled={disabled}
                readOnly={locked}
                variant="borderless"
                rows={1}
                autoGrow
                maxRows={4}
                onChange={(e) => edit(e.target.value)}
                onKeyDown={(e) => {
                  if (
                    e.key === "Enter" &&
                    !e.shiftKey &&
                    !e.nativeEvent.isComposing
                  ) {
                    e.preventDefault();
                    if (!e.repeat) send();
                  }
                }}
              />
              {allowEmoji && choices.length > 0 && (
                <ReactionPicker
                  label="Insert emoji"
                  size="sm"
                  options={choices}
                  onPick={insertEmoji}
                  onCloseAutoFocus={(event) => {
                    if (caret.current === null || !input.current) return;
                    event.preventDefault();
                    input.current.focus({ preventScroll: true });
                    input.current.setSelectionRange(
                      caret.current,
                      caret.current,
                    );
                    caret.current = null;
                  }}
                >
                  <Button
                    size="sm"
                    variant="ghost"
                    iconOnly
                    aria-label="Insert emoji"
                    disabled={locked}
                  >
                    <HugeiconsIcon icon={SmileIcon} aria-hidden />
                  </Button>
                </ReactionPicker>
              )}
              <Button
                iconOnly
                size="sm"
                variant={phase === "error" ? "destructive" : "primary"}
                loading={pending}
                aria-label={phase === "error" ? "Retry send" : "Send"}
                disabled={
                  (locked && !pending) || (!text.trim() && !files.length)
                }
                onClick={send}
              >
                <HugeiconsIcon icon={ArrowUp02Icon} aria-hidden />
              </Button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
