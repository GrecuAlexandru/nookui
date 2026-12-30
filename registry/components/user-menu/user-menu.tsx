"use client";
import "../../foundation/tokens.css";
import { type ReactElement, useState } from "react";
import s from "./user-menu.module.css";
import { Button } from "../../primitives/button/button";
import { StatusDot } from "../../primitives/status-dot/status-dot";
import { IconMorph } from "../../primitives/icon-morph/icon-morph";
import { Avatar } from "../../primitives/avatar/avatar";
import {
  DropdownMenu,
  type DropdownMenuProps,
  type MenuItem,
} from "../../primitives/dropdown-menu/dropdown-menu";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  UserCircleIcon,
  Sun03Icon,
  ComputerIcon,
  Moon02Icon,
  Logout01Icon,
} from "@hugeicons/core-free-icons";
export type UserAccount = {
  id: string;
  name: string;
  email?: string;
  src?: string;
  disabled?: boolean;
};
export type UserPresence = "online" | "away" | "busy" | "offline";
export type UserAppearance = "light" | "dark" | "system";
export type UserMenuProps = Omit<DropdownMenuProps, "items" | "children"> & {
  user: UserAccount;
  accounts?: readonly UserAccount[];
  onAccountChange?: (account: UserAccount) => void;
  presence?: UserPresence;
  defaultPresence?: UserPresence;
  onPresenceChange?: (status: UserPresence) => void;
  appearance?: UserAppearance;
  defaultAppearance?: UserAppearance;
  onAppearanceChange?: (theme: UserAppearance) => void;
  showPresence?: boolean;
  showAppearance?: boolean;
  showName?: boolean;
  disabled?: boolean;
  trigger?: ReactElement;
  items?: readonly MenuItem[];
  onSignOut?: () => void;
  signOutLabel?: string;
};
const statuses = {
  online: "Available",
  away: "Away",
  busy: "Busy",
  offline: "Offline",
};
export function UserMenu({
  user,
  accounts = [],
  onAccountChange,
  presence,
  defaultPresence = "online",
  onPresenceChange,
  appearance,
  defaultAppearance = "system",
  onAppearanceChange,
  showPresence = true,
  showAppearance = true,
  showName = true,
  disabled,
  trigger,
  items = [],
  onSignOut,
  signOutLabel = "Sign out",
  size = "md",
  align = "end",
  className,
  ...props
}: UserMenuProps) {
  const [status, setStatus] = useState(defaultPresence),
    [mode, setMode] = useState(defaultAppearance),
    active = presence ?? status;
  const entries: MenuItem[] = [
    {
      type: "label",
      id: "identity",
      label: (
        <span className={s.identity}>
          <Avatar
            name={user.name}
            size={34}
            src={user.src}
            status={showPresence ? active : undefined}
            aria-hidden
          />
          <span>
            <strong>{user.name}</strong>
            {user.email && <span>{user.email}</span>}
          </span>
        </span>
      ),
    },
    { type: "separator", id: "profile-start" },
    ...items,
  ];
  if (accounts.length)
    entries.push({
      type: "submenu",
      id: "accounts",
      label: "Switch account",
      icon: <HugeiconsIcon icon={UserCircleIcon} />,
      items: [
        {
          type: "radio",
          id: "user",
          value: user.id,
          options: accounts.map((a) => ({
            id: a.id,
            label: a.name,
            disabled: a.disabled,
            icon: <Avatar name={a.name} src={a.src} size={20} />,
          })),
          onChange: (id) => {
            const next = accounts.find((a) => a.id === id);
            if (next) onAccountChange?.(next);
          },
        },
      ],
    });
  if ((items.length || accounts.length) && (showPresence || showAppearance))
    entries.push({ type: "separator", id: "preferences" });
  if (showPresence)
    entries.push({
      type: "submenu",
      id: "presence",
      label: statuses[active],
      icon: (
        <StatusDot
          className={s.dot}
          aria-hidden
          showLabel={false}
          status={active}
          pulse={false}
        />
      ),
      items: [
        {
          type: "radio",
          id: "status",
          value: active,
          options: Object.entries(statuses).map(([id, label]) => ({
            id,
            label,
            icon: (
              <StatusDot
                className={s.dot}
                aria-hidden
                showLabel={false}
                status={id}
                pulse={false}
              />
            ),
          })),
          onChange: (id) => {
            setStatus(id as UserPresence);
            onPresenceChange?.(id as UserPresence);
          },
        },
      ],
    });
  if (showAppearance)
    entries.push({
      type: "radio",
      id: "mode",
      inlineLabel: "Theme",
      icon: (
        <IconMorph
          name="theme"
          active={(appearance ?? mode) === "dark"}
          size={16}
        />
      ),
      value: appearance ?? mode,
      options: [
        {
          id: "light",
          label: "Light",
          icon: <HugeiconsIcon icon={Sun03Icon} />,
        },
        {
          id: "dark",
          label: "Dark",
          icon: <HugeiconsIcon icon={Moon02Icon} />,
        },
        {
          id: "system",
          label: "System",
          icon: <HugeiconsIcon icon={ComputerIcon} />,
        },
      ],
      onChange: (id) => {
        setMode(id as UserAppearance);
        onAppearanceChange?.(id as UserAppearance);
      },
    });
  if (onSignOut)
    entries.push(
      ...(entries.length > 2
        ? [{ type: "separator" as const, id: "exit" }]
        : []),
      {
        id: "signout",
        label: signOutLabel,
        onSelect: onSignOut,
        icon: <HugeiconsIcon icon={Logout01Icon} />,
      },
    );
  return (
    <DropdownMenu
      {...props}
      className={[s.menu, className].join(" ")}
      align={align}
      size={size}
      items={entries}
    >
      {trigger ?? (
        <Button
          aria-label={"Account menu for " + user.name}
          size={size}
          disabled={disabled}
          variant={showName ? "secondary" : "ghost"}
          className={s.trigger}
        >
          <Avatar
            name={user.name}
            src={user.src}
            size={{ sm: 22, md: 26, lg: 32 }[size]}
            status={showPresence ? active : undefined}
          />
          {showName && (
            <>
              <span className={s.name} key={user.id}>
                {user.name}
              </span>
              <IconMorph
                name="chevron"
                active={false}
                size="button"
                data-disclosure=""
                className={s.chevron}
              />
            </>
          )}
        </Button>
      )}
    </DropdownMenu>
  );
}
