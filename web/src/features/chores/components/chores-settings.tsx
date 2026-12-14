"use client";
// Owner WP: P5-16
// Legacy: views/choressettings.blade.php, public/viewjs/choressettings.js
import {
  PageActionButton,
  SettingNumber,
  SettingSwitch,
  SettingsGroup,
  SettingsPage,
} from "@/components/grocy/page-templates";

/** Chores settings: each control saves its user setting when it changes; OK only navigates. */
export function ChoresSettings() {
  return (
    <SettingsPage title="Chores settings">
      <SettingsGroup title="Chores overview">
        <SettingNumber
          settingKey="chores_due_soon_days"
          label="Due soon days"
          min={0}
          decimals={0}
          hint="Set to 0 to hide due soon filters/highlighting"
        />
        <SettingSwitch
          settingKey="chores_overview_swap_tracking_buttons"
          label="Swap track next schedule / track now buttons"
        />
      </SettingsGroup>
      <div>
        <PageActionButton action={{ label: "OK", href: "/choresoverview" }} />
      </div>
    </SettingsPage>
  );
}
