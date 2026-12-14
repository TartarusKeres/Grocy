"use client";
// Owner WP: P5-14
// Legacy: views/recipessettings.blade.php, public/viewjs/recipessettings.js
import {
  PageActionButton,
  SettingSwitch,
  SettingsGroup,
  SettingsPage,
} from "@/components/grocy/page-templates";

/** Recipes settings: each switch saves its user setting on change; "OK" only goes back. */
export function RecipesSettingsForm() {
  return (
    <SettingsPage title="Recipes settings">
      <SettingsGroup title="Recipes">
        <SettingSwitch
          settingKey="recipes_show_list_side_by_side"
          label="Show the recipe list and the recipe side by side"
        />
        <SettingSwitch
          settingKey="recipes_show_ingredient_checkbox"
          label="Show a little checkbox next to each ingredient to mark it as done"
          hint="The ingredient is crossed out when clicked, the status is not saved, means reset when the page is reloaded"
        />
      </SettingsGroup>
      <SettingsGroup title="Recipe card">
        <SettingSwitch
          settingKey="recipe_ingredients_group_by_product_group"
          label="Group ingredients by their product group"
        />
      </SettingsGroup>
      <div>
        <PageActionButton action={{ label: "OK", href: "/recipes" }} />
      </div>
    </SettingsPage>
  );
}
