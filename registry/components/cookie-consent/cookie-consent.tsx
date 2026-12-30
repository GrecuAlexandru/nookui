"use client";
import "../../foundation/tokens.css";
import {
  type ReactNode,
  type ComponentPropsWithRef,
  useRef,
  useLayoutEffect,
  useState,
  useId,
} from "react";
import { type ControlSize } from "../../foundation/field";
import { SmoothFace } from "../../foundation/smooth-face";
import { useTask } from "../../foundation/use-task";
import s from "./cookie-consent.module.css";
import w from "../../foundation/workflow.module.css";
import { Button } from "../../primitives/button/button";
import { Switch } from "../../primitives/switch/switch";
import { HugeiconsIcon } from "@hugeicons/react";
import { CookieIcon } from "@hugeicons/core-free-icons";
export type CookieCategory = {
  id: string;
  label: string;
  description?: ReactNode;
  required?: boolean;
  defaultEnabled?: boolean;
};
export type CookieChoices = Record<string, boolean>;
export type ConsentAction = "accept" | "reject" | "save";
const categoriesDefault: CookieCategory[] = [
  {
    id: "essential",
    label: "Essential",
    required: true,
    description: "Keeps core features working.",
  },
  {
    id: "preferences",
    label: "Preferences",
    description: "Remember your display settings.",
  },
  {
    id: "analytics",
    label: "Analytics",
    description: "Measure how features are used.",
  },
];
export function cookieChoices(
  categories: readonly CookieCategory[],
  action: ConsentAction,
  draft: CookieChoices = {},
): CookieChoices {
  return Object.fromEntries(
    categories.map((c) => [
      c.id,
      !!c.required ||
        action === "accept" ||
        (action === "save" && (draft[c.id] ?? !!c.defaultEnabled)),
    ]),
  );
}
export type CookieConsentProps = Omit<
  ComponentPropsWithRef<"div">,
  "onChange" | "defaultValue" | "title" | "children"
> & {
  categories?: readonly CookieCategory[];
  value?: CookieChoices | null;
  defaultValue?: CookieChoices | null;
  onChange?: (value: CookieChoices, action: ConsentAction) => void;
  onSave?: (value: CookieChoices, action: ConsentAction) => unknown;
  errorMessage?: string;
  defaultExpanded?: boolean;
  size?: ControlSize;
  variant?: "outline" | "soft" | "plain" | "bar" | "floating";
  title?: string;
  message?: ReactNode;
  policy?: ReactNode;
  disabled?: boolean;
  showReopen?: boolean;
  labels?: Partial<
    Record<ConsentAction | "customize" | "reopen" | "back", string>
  >;
};
export function CookieConsent({
  categories = categoriesDefault,
  value,
  defaultValue = null,
  onSave,
  onChange,
  errorMessage = "Could not save your choices. Try again.",
  defaultExpanded,
  size = "md",
  variant = "outline",
  title = "Cookie preferences",
  message = "Optional cookies help us remember your settings and understand how you use this site.",
  policy,
  disabled,
  showReopen = true,
  labels,
  className,
  ...props
}: CookieConsentProps) {
  const [local, set] = useState(defaultValue),
    current = value === undefined ? local : value,
    [draft, edit] = useState<CookieChoices | null>(() =>
      defaultExpanded ? cookieChoices(categories, "save", current ?? {}) : null,
    ),
    task = useTask(),
    busy = task.phase === "pending",
    locked = disabled || busy,
    expanded = draft !== null,
    wide = variant === "bar" || variant === "floating",
    summary = wide && !expanded,
    [saving, save] = useState<ConsentAction>(),
    [failed, fail] = useState(false);
  const action = useRef<HTMLButtonElement>(null),
    restore = useRef(false),
    id = useId();
  useLayoutEffect(() => {
    if (restore.current) {
      action.current?.focus({ preventScroll: true });
      restore.current = false;
    }
  }, [expanded, current]);
  function open(next: boolean) {
    fail(false);
    restore.current = true;
    edit(next ? cookieChoices(categories, "save", current ?? {}) : null);
  }
  function submit(kind: ConsentAction) {
    const next = cookieChoices(categories, kind, draft ?? {});
    fail(false);
    save(kind);
    void task.run(
      () => onSave?.(next, kind),
      () => {
        set(next);
        edit(null);
        restore.current = true;
        onChange?.(next, kind);
      },
      () => fail(true),
    );
  }
  if (current && !expanded)
    return showReopen ? (
      <Button
        ref={action}
        className={[w.swap, variant === "floating" && s.reopen]
          .filter(Boolean)
          .join(" ")}
        iconOnly={variant === "floating"}
        aria-label={labels?.reopen ?? "Cookie settings"}
        disabled={disabled}
        size={size}
        variant="secondary"
        onClick={() => open(true)}
      >
        <HugeiconsIcon icon={CookieIcon} />
        {variant !== "floating" && (labels?.reopen ?? "Cookie settings")}
      </Button>
    ) : null;
  const customize = (
    <Button
      ref={action}
      aria-expanded={expanded}
      aria-controls={id + "-choices"}
      size="sm"
      disabled={locked}
      variant="ghost"
      onClick={() => open(!expanded)}
    >
      {expanded ? (labels?.back ?? "Back") : (labels?.customize ?? "Customize")}
    </Button>
  );
  return (
    <div
      {...props}
      aria-labelledby={summary ? undefined : id}
      aria-label={summary ? title : undefined}
      data-summary={summary}
      role="group"
      aria-busy={busy}
      className={[w.root, w.panel, s.card, className].join(" ")}
      data-size={size}
      data-variant={variant}
      data-disabled={disabled}
    >
      <SmoothFace radius={16} />
      {!summary && (
        <div className={s.head}>
          <HugeiconsIcon
            icon={CookieIcon}
            size={21}
            strokeWidth={1.6}
            aria-hidden
          />
          <strong id={id} className={w.title}>
            {title}
          </strong>
          {customize}
        </div>
      )}
      <div className={s.intro}>
        {message} {policy}
      </div>
      <div
        id={id + "-choices"}
        className={s.options}
        data-expanded={expanded}
        inert={!expanded}
        aria-hidden={!expanded}
      >
        <div data-nook-scroll="">
          {categories.map((c) => (
            <div key={c.id} className={s.option}>
              <Switch
                label={
                  <span className={s.label}>
                    {c.label}
                    {c.required && <small>Always on</small>}
                  </span>
                }
                description={c.description}
                checked={!!c.required || !!draft?.[c.id]}
                disabled={!expanded || locked || c.required}
                placement="end"
                size={size}
                onChange={(e) => {
                  edit({ ...draft, [c.id]: e.target.checked });
                  fail(false);
                }}
              />
            </div>
          ))}
        </div>
      </div>
      {failed && (
        <div className={w.error} role="alert">
          {errorMessage}
        </div>
      )}
      <div className={s.actions}>
        {summary && customize}
        {(!expanded || wide) && (
          <Button
            size={size}
            variant="secondary"
            disabled={disabled || (busy && saving !== "reject")}
            loading={busy && saving === "reject"}
            onClick={() => submit("reject")}
          >
            {labels?.reject ?? "Reject all"}
          </Button>
        )}
        {expanded && wide && (
          <Button
            size={size}
            variant="secondary"
            disabled={disabled || (busy && saving !== "accept")}
            loading={busy && saving === "accept"}
            onClick={() => submit("accept")}
          >
            {labels?.accept ?? "Accept all"}
          </Button>
        )}
        <Button
          size={size}
          loading={busy && saving === (expanded ? "save" : "accept")}
          disabled={
            disabled || (busy && saving !== (expanded ? "save" : "accept"))
          }
          onClick={() => submit(expanded ? "save" : "accept")}
        >
          {expanded
            ? (labels?.save ?? "Save choices")
            : (labels?.accept ?? "Accept all")}
        </Button>
      </div>
    </div>
  );
}
