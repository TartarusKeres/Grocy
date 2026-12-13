"use client";
// Owner WP: P4-11
/**
 * SettingsPage: the `*settings` pages and the user settings. Grouped controls with label and help
 * text that save themselves (port of grocy.js `.user-setting-control`: save on change, skip invalid
 * values, checkbox → boolean). Text and number controls save debounced while typing and at once on
 * blur; a small "Saved" indicator in the header confirms each save. No Save button.
 *
 * ```tsx
 * <SettingsPage title="Stock settings">
 *   <SettingsGroup title="Presets for new products">
 *     <SettingSelect settingKey="product_presets_location_id" label="Location" options={…} />
 *   </SettingsGroup>
 *   <SettingsGroup title="Stock overview">
 *     <SettingNumber settingKey="stock_due_soon_days" label="Due soon days" />
 *     <SettingSwitch settingKey="show_icon_on_stock_overview_page_when_product_is_on_shopping_list" label="…" />
 *   </SettingsGroup>
 * </SettingsPage>
 * ```
 */
import { CheckIcon, LoaderCircleIcon } from "lucide-react";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import {
  NumberInput,
  useNumberSettings,
  validateNumber,
  type NumberKind,
} from "@/components/grocy/number-input";
import { useUserSetting, type UserSettingValue } from "@/components/providers/user-settings";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

import { PageHeader } from "./page-header";

/** Debounce of text and number settings while typing (ms). */
export const SETTING_SAVE_DEBOUNCE_MS = 600;
/** How long "Saved" stays visible (ms). */
const SAVED_VISIBLE_MS = 2500;

export type SaveStatus = "idle" | "saving" | "saved";

interface SaveTracker {
  readonly status: SaveStatus;
  readonly track: (save: Promise<void>) => void;
}

const SaveTrackerContext = createContext<SaveTracker | null>(null);

function useSaveTrackerState(): SaveTracker {
  const [status, setStatus] = useState<SaveStatus>("idle");
  const pending = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const track = useCallback((save: Promise<void>) => {
    pending.current += 1;
    clearTimeout(timer.current);
    setStatus("saving");
    void save.finally(() => {
      pending.current -= 1;
      if (pending.current > 0) return;
      setStatus("saved");
      timer.current = setTimeout(() => setStatus("idle"), SAVED_VISIBLE_MS);
    });
  }, []);
  return useMemo(() => ({ status, track }), [status, track]);
}

/** "Saving…" / "Saved" indicator (polite live region). */
export function SavedIndicator({ status }: { readonly status: SaveStatus }) {
  return (
    <span
      role="status"
      aria-live="polite"
      data-slot="saved-indicator"
      className="inline-flex min-h-5 items-center gap-1 text-sm text-muted-foreground"
    >
      {status === "saving" ? (
        <>
          <LoaderCircleIcon aria-hidden="true" className="size-4 animate-spin" />
          Saving…
        </>
      ) : status === "saved" ? (
        <>
          <CheckIcon aria-hidden="true" className="size-4 text-success" />
          Saved
        </>
      ) : null}
    </span>
  );
}

export interface SettingsPageProps {
  readonly title: ReactNode;
  readonly description?: ReactNode;
  /** `SettingsGroup`s. */
  readonly children: ReactNode;
  readonly className?: string;
}

export function SettingsPage({ title, description, children, className }: SettingsPageProps) {
  const tracker = useSaveTrackerState();
  return (
    <div
      data-template="settings-page"
      className={cn("mx-auto grid w-full max-w-[720px] gap-4", className)}
    >
      <PageHeader
        title={title}
        description={description}
        actions={<SavedIndicator status={tracker.status} />}
      />
      <SaveTrackerContext.Provider value={tracker}>{children}</SaveTrackerContext.Provider>
    </div>
  );
}

export interface SettingsGroupProps {
  readonly title: ReactNode;
  readonly description?: ReactNode;
  readonly children: ReactNode;
}

export function SettingsGroup({ title, description, children }: SettingsGroupProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>{title}</h2>
        </CardTitle>
        {description ? <CardDescription>{description}</CardDescription> : null}
      </CardHeader>
      <CardContent className="grid gap-5">{children}</CardContent>
    </Card>
  );
}

/**
 * One user setting with auto-save: `[value, set, flush]`. `set(v)` updates at once and saves after
 * `debounceMs` (0 = immediately); `flush()` saves a pending value now (call on blur). Pending values
 * are saved on unmount too.
 */
export function useAutoSaveSetting(
  key: string,
  debounceMs = 0,
): readonly [UserSettingValue, (value: UserSettingValue) => void, () => void] {
  const [stored, save] = useUserSetting(key);
  const tracker = useContext(SaveTrackerContext);
  const [draft, setDraft] = useState<{ value: UserSettingValue } | null>(null);
  const pending = useRef<{ value: UserSettingValue } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const flush = useCallback(() => {
    clearTimeout(timer.current);
    const next = pending.current;
    if (!next) return;
    pending.current = null;
    const promise = save(next.value).finally(() => {
      // Keep showing a newer value typed while this one was saving.
      if (!pending.current) setDraft(null);
    });
    tracker?.track(promise);
  }, [save, tracker]);

  const flushRef = useRef(flush);
  useEffect(() => {
    flushRef.current = flush;
  }, [flush]);
  useEffect(() => () => flushRef.current(), []);

  const set = useCallback(
    (value: UserSettingValue) => {
      pending.current = { value };
      setDraft({ value });
      clearTimeout(timer.current);
      if (debounceMs > 0) {
        timer.current = setTimeout(() => flushRef.current(), debounceMs);
      } else {
        flushRef.current();
      }
    },
    [debounceMs],
  );

  return [draft ? draft.value : stored, set, flush] as const;
}

interface SettingFieldProps {
  readonly settingKey: string;
  readonly label: ReactNode;
  /** Help text under the control (muted). */
  readonly hint?: ReactNode;
  readonly disabled?: boolean;
}

function SettingRow({
  id,
  label,
  hint,
  error,
  children,
}: {
  readonly id: string;
  readonly label: ReactNode;
  readonly hint?: ReactNode;
  readonly error?: string | null;
  readonly children: ReactNode;
}) {
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {hint ? (
        <p id={`${id}-hint`} className="text-sm text-muted-foreground">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-error`} className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function describedBy(id: string, hint: unknown, error: unknown): string | undefined {
  const ids = [hint ? `${id}-hint` : null, error ? `${id}-error` : null].filter(Boolean);
  return ids.length > 0 ? ids.join(" ") : undefined;
}

/** True for `true`, `1` and `"1"` (how legacy stores checkbox settings). */
export function settingIsChecked(value: UserSettingValue): boolean {
  return value === true || value === 1 || value === "1" || value === "true";
}

/** Checkbox setting (saved as boolean, like legacy). */
export function SettingSwitch({ settingKey, label, hint, disabled }: SettingFieldProps) {
  const id = useId();
  const [value, set] = useAutoSaveSetting(settingKey);
  return (
    <div className="grid gap-1.5">
      <div className="flex items-center gap-3">
        <Switch
          id={id}
          checked={settingIsChecked(value)}
          disabled={disabled}
          aria-describedby={describedBy(id, hint, null)}
          onCheckedChange={(checked) => set(checked)}
        />
        <Label htmlFor={id} className="font-normal">
          {label}
        </Label>
      </div>
      {hint ? (
        <p id={`${id}-hint`} className="text-sm text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

/** Free-text setting, saved debounced and on blur. */
export function SettingText({ settingKey, label, hint, disabled }: SettingFieldProps) {
  const id = useId();
  const [value, set, flush] = useAutoSaveSetting(settingKey, SETTING_SAVE_DEBOUNCE_MS);
  return (
    <SettingRow id={id} label={label} hint={hint}>
      <Input
        id={id}
        value={value === null ? "" : String(value)}
        disabled={disabled}
        aria-describedby={describedBy(id, hint, null)}
        onChange={(event) => set(event.target.value)}
        onBlur={flush}
      />
    </SettingRow>
  );
}

export interface SettingNumberProps extends SettingFieldProps {
  readonly kind?: NumberKind;
  readonly decimals?: number;
  /** Legacy default 0. */
  readonly min?: number;
  readonly max?: number | null;
  /** Unit after the value (e.g. "days"). */
  readonly unit?: string;
}

function toNumber(value: UserSettingValue): number | null {
  if (value === null || value === "") return null;
  const number = Number(value);
  return Number.isNaN(number) ? null : number;
}

/** Number setting: invalid values (legacy `checkValidity()` fails) are shown but not saved. */
export function SettingNumber({
  settingKey,
  label,
  hint,
  disabled,
  kind,
  decimals: decimalsProp,
  min = 0,
  max = null,
  unit,
}: SettingNumberProps) {
  const id = useId();
  const numberSettings = useNumberSettings(kind ?? "generic");
  const decimals = decimalsProp ?? numberSettings.decimals;
  const [stored, set, flush] = useAutoSaveSetting(settingKey, SETTING_SAVE_DEBOUNCE_MS);
  // The text being typed (NaN while not a number) lives here; only valid numbers reach the store.
  const [local, setLocal] = useState<{ value: number | null } | null>(null);
  const value = local ? local.value : toNumber(stored);
  const error = local ? validateNumber(local.value, { min, max, decimals }) : null;
  return (
    <SettingRow id={id} label={label} hint={hint} error={error}>
      <NumberInput
        id={id}
        value={value}
        kind={kind}
        decimals={decimals}
        min={min}
        max={max}
        unit={unit}
        disabled={disabled}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, hint, error)}
        onChange={(next) => {
          setLocal({ value: next });
          if (validateNumber(next, { min, max, decimals }) === null) set(next);
        }}
        onBlur={() => {
          flush();
          if (local && validateNumber(local.value, { min, max, decimals }) === null) setLocal(null);
        }}
      />
    </SettingRow>
  );
}

export interface SettingSelectOption {
  readonly value: string;
  readonly label: string;
}

export interface SettingSelectProps extends SettingFieldProps {
  readonly options: readonly SettingSelectOption[];
  /** Label of an empty choice (saved as `""`), e.g. "None"; omit for no empty choice. */
  readonly emptyLabel?: string;
}

const EMPTY = "__empty__";

/** Select setting (value saved as string, like legacy `element.val()`). */
export function SettingSelect({
  settingKey,
  label,
  hint,
  disabled,
  options,
  emptyLabel,
}: SettingSelectProps) {
  const id = useId();
  const [value, set] = useAutoSaveSetting(settingKey);
  const text = value === null || value === "" ? (emptyLabel ? EMPTY : "") : String(value);
  return (
    <SettingRow id={id} label={label} hint={hint}>
      <Select
        value={text}
        disabled={disabled}
        onValueChange={(next) => set(next === EMPTY ? "" : next)}
      >
        <SelectTrigger
          id={id}
          className="h-9 w-full"
          aria-describedby={describedBy(id, hint, null)}
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {emptyLabel ? <SelectItem value={EMPTY}>{emptyLabel}</SelectItem> : null}
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </SettingRow>
  );
}
