"use client";
// Owner WP: P5-07
// Legacy: views/stocksettings.blade.php, public/viewjs/stocksettings.js
import {
  PageActionButton,
  SettingNumber,
  SettingSelect,
  SettingSwitch,
  SettingsGroup,
  SettingsPage,
  settingIsChecked,
} from "@/components/grocy/page-templates";
import { useFeatureFlag } from "@/components/providers/shell";
import { useUserSetting } from "@/components/providers/user-settings";

import type { NamedOption, StockSettingsData } from "../types";

/** Legacy selects start with an empty option whose value is `-1` (the "no preset" default). */
function presetOptions(rows: readonly NamedOption[]) {
  return [{ value: "-1", label: "None" }].concat(
    rows.map((row) => ({ value: String(row.id), label: row.name })),
  );
}

export function StockSettingsForm({ data }: { readonly data: StockSettingsData }) {
  const locationTracking = useFeatureFlag("STOCK_LOCATION_TRACKING");
  const openedTracking = useFeatureFlag("STOCK_PRODUCT_OPENED_TRACKING");
  const priceTracking = useFeatureFlag("STOCK_PRICE_TRACKING");
  const [useQuickConsume] = useUserSetting("stock_default_consume_amount_use_quick_consume_amount");

  return (
    <SettingsPage title="Stock settings">
      <SettingsGroup title="Presets for new products">
        {locationTracking ? (
          <SettingSelect
            settingKey="product_presets_location_id"
            label="Location"
            options={presetOptions(data.locations)}
          />
        ) : null}
        <SettingSelect
          settingKey="product_presets_product_group_id"
          label="Product group"
          options={presetOptions(data.productGroups)}
        />
        <SettingSelect
          settingKey="product_presets_qu_id"
          label="Quantity unit"
          options={presetOptions(data.quantityUnits)}
        />
        <SettingNumber
          settingKey="product_presets_default_due_days"
          label="Default due days"
          min={-1}
          decimals={0}
        />
        {openedTracking ? (
          <SettingSwitch
            settingKey="product_presets_treat_opened_as_out_of_stock"
            label="Treat opened as out of stock"
          />
        ) : null}
      </SettingsGroup>

      <SettingsGroup title="Stock overview">
        <SettingNumber
          settingKey="stock_due_soon_days"
          label="Due soon days"
          min={1}
          decimals={0}
        />
        <SettingSwitch
          settingKey="show_icon_on_stock_overview_page_when_product_is_on_shopping_list"
          label="Show an icon if the product is already on the shopping list"
        />
        <SettingSwitch
          settingKey="stock_overview_show_all_out_of_stock_products"
          label="Show all out of stock products"
          hint="By default the stock overview page lists all products which are currently in stock or below their min. stock amount - when this is enabled, all (active) products are always shown"
        />
      </SettingsGroup>

      <SettingsGroup title="Purchase">
        <SettingNumber
          settingKey="stock_default_purchase_amount"
          label="Default amount for purchase"
          kind="amount"
        />
        <SettingSwitch
          settingKey="show_purchased_date_on_purchase"
          label="Show purchased date on purchase and inventory page (otherwise the purchased date defaults to today)"
        />
        <SettingSwitch
          settingKey="show_warning_on_purchase_when_due_date_is_earlier_than_next"
          label="Show a warning when the due date of the purchased product is earlier than the next due date in stock"
        />
      </SettingsGroup>

      <SettingsGroup title="Consume">
        <SettingNumber
          settingKey="stock_default_consume_amount"
          label="Default amount for consume"
          kind="amount"
          disabled={settingIsChecked(useQuickConsume)}
        />
        <SettingSwitch
          settingKey="stock_default_consume_amount_use_quick_consume_amount"
          label='Use the products "Quick consume amount"'
        />
      </SettingsGroup>

      <SettingsGroup title="Common">
        <SettingNumber
          settingKey="stock_decimal_places_amounts"
          label="Decimal places allowed for amounts"
          min={0}
          max={10}
          decimals={0}
        />
        {priceTracking ? (
          <>
            <SettingNumber
              settingKey="stock_decimal_places_prices_input"
              label="Decimal places allowed for prices (input)"
              min={0}
              max={10}
              decimals={0}
            />
            <SettingNumber
              settingKey="stock_decimal_places_prices_display"
              label="Decimal places allowed for prices (display)"
              min={0}
              max={10}
              decimals={0}
            />
            <SettingSwitch
              settingKey="stock_auto_decimal_separator_prices"
              label="Add decimal separator automatically for price inputs"
              hint="When enabled, you always have to enter the value including decimal places, the decimal separator will be automatically added based on the amount of allowed decimal places"
            />
          </>
        ) : null}
      </SettingsGroup>

      <div>
        <PageActionButton action={{ label: "OK", href: "/" }} />
      </div>
    </SettingsPage>
  );
}
