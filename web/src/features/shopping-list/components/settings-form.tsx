"use client";
// Owner WP: P5-12
/**
 * Shopping list settings (legacy `shoppinglistsettings`): every control saves its user setting at
 * once. ADR-011: the month-view calendar setting is dropped; the header toggles legacy repeats at
 * the top live in the header/user settings already.
 */
import Link from "next/link";

import {
  SettingSelect,
  SettingSwitch,
  SettingsGroup,
  SettingsPage,
  settingIsChecked,
} from "@/components/grocy/page-templates";
import { useUserSetting } from "@/components/providers/user-settings";
import { Button } from "@/components/ui/button";

const AUTO_ADD = "shopping_list_auto_add_below_min_stock_amount";

export function ShoppingListSettingsForm({
  lists,
}: {
  readonly lists: readonly { readonly id: number; readonly name: string }[];
}) {
  const [autoAdd] = useUserSetting(AUTO_ADD);
  return (
    <SettingsPage title="Shopping list settings">
      <SettingsGroup title="Shopping list">
        <SettingSwitch
          settingKey="shopping_list_round_up"
          label="Round up quantity amounts to the nearest whole number"
        />
        <SettingSwitch
          settingKey={AUTO_ADD}
          label="Automatically add products that are below their defined min. stock amount to the shopping list"
        />
        <SettingSelect
          settingKey="shopping_list_auto_add_below_min_stock_amount_list_id"
          label="Shopping list"
          disabled={!settingIsChecked(autoAdd)}
          options={lists.map((l) => ({ value: String(l.id), label: l.name }))}
        />
      </SettingsGroup>
      <SettingsGroup title="Shopping list to stock workflow">
        <SettingSwitch
          settingKey="shopping_list_to_stock_workflow_auto_submit_when_prefilled"
          label='Automatically do the booking using the last price and the amount of the shopping list item, if the product has "Default due days" set'
        />
      </SettingsGroup>
      <div>
        <Button asChild>
          <Link href="/">OK</Link>
        </Button>
      </div>
    </SettingsPage>
  );
}
