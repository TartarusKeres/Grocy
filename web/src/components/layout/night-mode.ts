// Owner WP: P1-13
/**
 * Night mode: port of `CheckNightMode()` (public/js/grocy_nightmode.js).
 *
 * Pure and isomorphic. {@link computeNightMode} decides; {@link nightModeInitScript} is the same
 * logic as a self-contained inline script that runs in <head> before first paint (no flash).
 */

/** A raw user-setting value as the server stores it (`"1"`, `"0"`, `true`, `"20:00"`, …). */
export type RawSetting = string | number | boolean | null | undefined;

export interface NightModeSettings {
  readonly night_mode?: RawSetting;
  readonly auto_night_mode_enabled?: RawSetting;
  readonly auto_night_mode_time_range_from?: RawSetting;
  readonly auto_night_mode_time_range_to?: RawSetting;
  readonly auto_night_mode_time_range_goes_over_midnight?: RawSetting;
  readonly night_mode_enabled_internal?: RawSetting;
}

export type NightModeOption = "on" | "off" | "follow-system";

/** Port of legacy `BoolVal` (grocy.js): `true`, `"true"`, `"1"`, `1` are true. */
export function boolVal(value: RawSetting): boolean {
  if (typeof value === "boolean") return value;
  if (typeof value === "number") return value === 1;
  if (typeof value === "string") {
    const v = value.toLowerCase();
    return v === "true" || v === "1";
  }
  return false;
}

/** Minutes since midnight of a strict `HH:mm` value, or `null` when invalid (moment strict parse). */
export function parseHhMm(value: RawSetting): number | null {
  if (typeof value !== "string") return null;
  const m = /^(\d{2}):(\d{2})$/.exec(value);
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h > 23 || min > 59) return null;
  return h * 60 + min;
}

/**
 * Whether night mode is on (`night_mode_enabled_internal`), or `null` when the auto time range is
 * invalid (legacy returns early and keeps the previous state).
 *
 * @param now local wall-clock time
 * @param prefersDark `prefers-color-scheme: dark`
 * @param authenticated legacy forces `follow-system` when nobody is logged in
 */
export function computeNightMode(
  settings: NightModeSettings,
  now: Date,
  prefersDark: boolean,
  authenticated = true,
): boolean | null {
  const mode = authenticated ? String(settings.night_mode ?? "follow-system") : "follow-system";

  if (mode !== "follow-system" && boolVal(settings.auto_night_mode_enabled)) {
    const start = parseHhMm(settings.auto_night_mode_time_range_from);
    const end = parseHhMm(settings.auto_night_mode_time_range_to);
    if (start === null || end === null) {
      return null;
    }
    // moment: start/end are today; "over midnight" moves end to tomorrow; isBetween is exclusive.
    const nowMin = now.getHours() * 60 + now.getMinutes() + now.getSeconds() / 60;
    const endMin = boolVal(settings.auto_night_mode_time_range_goes_over_midnight)
      ? end + 24 * 60
      : end;
    return nowMin > start && nowMin < endMin;
  }

  if (mode === "on") return true;
  if (mode === "off") return false;
  if (mode === "follow-system") return prefersDark;
  // Unknown value: keep the stored state, like legacy (no branch matches).
  return boolVal(settings.night_mode_enabled_internal);
}

/**
 * Inline script for <head>: sets the `dark` class on <html> before first paint. The same rules as
 * {@link computeNightMode}, inlined because the script cannot import modules.
 */
export function nightModeInitScript(settings: NightModeSettings, authenticated: boolean): string {
  const data = JSON.stringify({
    m: authenticated ? String(settings.night_mode ?? "follow-system") : "follow-system",
    a: boolVal(settings.auto_night_mode_enabled),
    f: settings.auto_night_mode_time_range_from ?? null,
    t: settings.auto_night_mode_time_range_to ?? null,
    o: boolVal(settings.auto_night_mode_time_range_goes_over_midnight),
    i: boolVal(settings.night_mode_enabled_internal),
  }).replace(/</g, "\\u003c");
  return `(function(){try{var s=${data};function p(v){var m=/^(\\d{2}):(\\d{2})$/.exec(typeof v==="string"?v:"");if(!m||+m[1]>23||+m[2]>59)return null;return +m[1]*60+ +m[2];}var d=s.i;if(s.m!=="follow-system"&&s.a){var a=p(s.f),b=p(s.t);if(a!==null&&b!==null){var n=new Date(),x=n.getHours()*60+n.getMinutes()+n.getSeconds()/60;if(s.o)b+=1440;d=x>a&&x<b;}}else if(s.m==="on"){d=true;}else if(s.m==="off"){d=false;}else if(s.m==="follow-system"){d=window.matchMedia("(prefers-color-scheme: dark)").matches;}document.documentElement.classList.toggle("dark",!!d);}catch(e){}})();`;
}
