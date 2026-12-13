"use client";
// Owner WP: P5-02
// Legacy: views/usersettings.blade.php (only "Language", dropped by ADR-011) plus the per-user
// display settings of the legacy top bar menu (auto reload, clock, night mode, keep screen on).
import {
  SettingSelect,
  SettingSwitch,
  SettingText,
  SettingsGroup,
  SettingsPage,
} from "@/components/grocy/page-templates";

const NIGHT_MODE_OPTIONS = [
  { value: "on", label: "On" },
  { value: "follow-system", label: "Use system setting" },
  { value: "off", label: "Off" },
] as const;

export function UserSettingsForm() {
  return (
    <SettingsPage title="User settings">
      <SettingsGroup title="Display">
        <SettingSwitch
          settingKey="auto_reload_on_db_change"
          label="Auto reload on external changes"
        />
        <SettingSwitch settingKey="show_clock_in_header" label="Show clock in header" />
        <SettingSwitch settingKey="keep_screen_on" label="Keep screen on" />
        <SettingSwitch
          settingKey="keep_screen_on_when_fullscreen_card"
          label='Keep screen on while displaying a "fullscreen-card"'
        />
      </SettingsGroup>
      <SettingsGroup title="Night mode">
        <SettingSelect settingKey="night_mode" label="Night mode" options={NIGHT_MODE_OPTIONS} />
        <SettingSwitch settingKey="auto_night_mode_enabled" label="Auto enable in time range" />
        <SettingText settingKey="auto_night_mode_time_range_from" label="From (in format HH:mm)" />
        <SettingText settingKey="auto_night_mode_time_range_to" label="To (in format HH:mm)" />
        <SettingSwitch
          settingKey="auto_night_mode_time_range_goes_over_midnight"
          label="Time range goes over midnight"
        />
      </SettingsGroup>
    </SettingsPage>
  );
}
