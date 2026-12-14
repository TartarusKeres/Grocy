"use client";
// Owner WP: P1-13
/**
 * Top bar of the app shell: sidebar toggle (drawer on mobile), the optional header clock slot, and
 * the legacy right-hand menus: View settings (sliders), Settings (wrench) and the user menu.
 */
import { SlidersHorizontal, User, Wrench } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useId, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { useUserSetting } from "@/components/providers/user-settings";

import logoSvg from "../../../public/img/logo.svg";

import { NavIcon } from "./nav-icons";
import { boolVal, parseHhMm } from "./night-mode";
import type { NavLink } from "./navigation";

function SettingCheckbox({ settingKey, children }: { settingKey: string; children: ReactNode }) {
  const id = useId();
  const [value, setValue] = useUserSetting(settingKey);
  return (
    <div className="flex items-center gap-2">
      <Checkbox
        id={id}
        checked={boolVal(value)}
        onCheckedChange={(checked) => void setValue(checked === true)}
      />
      <Label htmlFor={id} className="font-normal">
        {children}
      </Label>
    </div>
  );
}

function TimeSetting({ settingKey, label }: { settingKey: string; label: string }) {
  const id = useId();
  const [value, setValue] = useUserSetting(settingKey);
  const [enabled] = useUserSetting("auto_night_mode_enabled");
  const text = typeof value === "string" ? value : "";
  const valid = parseHhMm(text) !== null;
  return (
    <div className="grid gap-1">
      <Label htmlFor={id} className="text-xs text-muted-foreground">
        {label} (in format HH:mm)
      </Label>
      <Input
        id={id}
        value={text}
        readOnly={!boolVal(enabled)}
        aria-invalid={!valid}
        inputMode="numeric"
        placeholder="HH:mm"
        onChange={(event) => void setValue(event.target.value)}
      />
    </div>
  );
}

/** Legacy "View settings" menu (sliders icon). Behaviour of auto reload, clock and keep-screen-on: P6-01. */
export function ViewSettingsMenu() {
  const [nightMode, setNightMode] = useUserSetting("night_mode");
  const radioId = useId();
  const options = [
    ["on", "On"],
    ["follow-system", "Use system setting"],
    ["off", "Off"],
  ] as const;
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon-lg" aria-label="View settings" title="View settings">
          <SlidersHorizontal aria-hidden="true" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="grid w-80 gap-3">
        <SettingCheckbox settingKey="auto_reload_on_db_change">
          Auto reload on external changes
        </SettingCheckbox>
        <SettingCheckbox settingKey="show_clock_in_header">Show clock in header</SettingCheckbox>
        <Separator />
        <fieldset className="grid gap-2">
          <legend className="mb-2 text-sm font-medium">Night mode</legend>
          <RadioGroup
            value={typeof nightMode === "string" ? nightMode : "follow-system"}
            onValueChange={(value) => void setNightMode(value, { force: true })}
            className="flex flex-wrap gap-4"
          >
            {options.map(([value, label]) => (
              <div key={value} className="flex items-center gap-2">
                <RadioGroupItem value={value} id={`${radioId}-${value}`} />
                <Label htmlFor={`${radioId}-${value}`} className="font-normal">
                  {label}
                </Label>
              </div>
            ))}
          </RadioGroup>
          <SettingCheckbox settingKey="auto_night_mode_enabled">
            Auto enable in time range
          </SettingCheckbox>
          <div className="grid grid-cols-2 gap-2">
            <TimeSetting settingKey="auto_night_mode_time_range_from" label="From" />
            <TimeSetting settingKey="auto_night_mode_time_range_to" label="To" />
          </div>
          <SettingCheckbox settingKey="auto_night_mode_time_range_goes_over_midnight">
            Time range goes over midnight
          </SettingCheckbox>
        </fieldset>
        <Separator />
        <SettingCheckbox settingKey="keep_screen_on">Keep screen on</SettingCheckbox>
        <SettingCheckbox settingKey="keep_screen_on_when_fullscreen_card">
          Keep screen on while displaying a &quot;fullscreen-card&quot;
        </SettingCheckbox>
      </PopoverContent>
    </Popover>
  );
}

function LinkMenu({
  label,
  trigger,
  groups,
}: {
  /** Accessible name for icon-only triggers; omit when the trigger has visible text. */
  label?: string;
  trigger: ReactNode;
  groups: readonly (readonly NavLink[])[];
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="lg" aria-label={label} title={label}>
          {trigger}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-56">
        {groups.map((group, index) => (
          <div key={group[0]?.href ?? index} role="none">
            {index > 0 ? <DropdownMenuSeparator /> : null}
            {group.map((link) => (
              <DropdownMenuItem key={link.href} asChild>
                <Link href={link.href} prefetch={link.href === "/logout" ? false : undefined}>
                  <NavIcon name={link.icon} />
                  {link.label}
                </Link>
              </DropdownMenuItem>
            ))}
          </div>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Header clock slot (legacy `#clock-container`); the ticking clock itself is P6-01's. */
export function HeaderClockSlot() {
  const [show] = useUserSetting("show_clock_in_header");
  if (!boolVal(show)) return null;
  return <span data-slot="header-clock" className="text-sm text-muted-foreground italic" />;
}

export interface TopBarProps {
  readonly settings: readonly (readonly NavLink[])[];
  readonly userMenu: readonly NavLink[] | null;
  readonly userDisplayName: string | null;
}

export function TopBar({ settings, userMenu, userDisplayName }: TopBarProps) {
  return (
    <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center gap-2 border-b bg-background/95 px-4 backdrop-blur supports-backdrop-filter:bg-background/80 lg:px-6">
      <SidebarTrigger className="-ml-1 size-9" aria-label="Toggle navigation" />
      <Link href="/" className="flex min-h-10 items-center lg:hidden" aria-label="Grocy home">
        <Image src={logoSvg} alt="Grocy" width={91} height={24} className="dark:brightness-150" />
      </Link>
      <HeaderClockSlot />
      <div className="ml-auto flex items-center gap-1">
        {userMenu ? (
          <LinkMenu
            trigger={
              <>
                <User aria-hidden="true" />
                <span className="max-sm:sr-only">{userDisplayName}</span>
              </>
            }
            groups={[userMenu.slice(0, 1), userMenu.slice(1)]}
          />
        ) : null}
        <ViewSettingsMenu />
        <LinkMenu label="Settings" trigger={<Wrench aria-hidden="true" />} groups={settings} />
      </div>
    </header>
  );
}
