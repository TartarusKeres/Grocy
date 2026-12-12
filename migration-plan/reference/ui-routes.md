# Inventory: UI routes -> Next.js pages

> Source: `routes.php` (84 UI routes). Blade view = `views/<view>.blade.php`, view JS = `public/viewjs/<js>.js`.
> Target file paths are relative to `web/src/app/`. Owning a page = owning `page.tsx` plus `loading.tsx`, `error.tsx` and `_components/**` in the same folder (not nested route folders).

| Method | Legacy path | Legacy handler | Blade view | View JS | Target file | Owner WP |
|---|---|---|---|---|---|---|
| GET | `/` | `SystemController::Root` | — | — | `page.tsx` | [P1-13](../work-packages/P1-13-design-system-application-shell.md) |
| GET | `/about` | `SystemController::About` | `about` | `about` | `(app)/about/page.tsx` | [P5-01](../work-packages/P5-01-pages-login-about-api-docs-api-keys-barcode-scan.md) |
| GET | `/manifest` | `SystemController::Manifest` | — | — | `manifest/route.ts` | [P6-01](../work-packages/P6-01-client-runtime-behaviours-web-manifest.md) |
| GET | `/barcodescannertesting` | `SystemController::BarcodeScannerTesting` | `barcodescannertesting` | `barcodescannertesting` | `(app)/barcodescannertesting/page.tsx` | [P4-10](../work-packages/P4-10-camera-barcode-scanner.md) |
| GET | `/login` | `LoginController::LoginPage` | `login` | `login` | `(public)/login/page.tsx` | [P5-01](../work-packages/P5-01-pages-login-about-api-docs-api-keys-barcode-scan.md) |
| POST | `/login` | `LoginController::ProcessLogin` | — | — | `(public)/login/page.tsx` | [P5-01](../work-packages/P5-01-pages-login-about-api-docs-api-keys-barcode-scan.md) |
| GET | `/logout` | `LoginController::Logout` | — | — | `logout/route.ts` | [P1-09](../work-packages/P1-09-authentication-sessions-api-keys-permissions-req.md) |
| GET | `/userfields` | `GenericEntityController::UserfieldsList` | `userfields` | `userfields` | `(app)/userfields/page.tsx` | [P5-03](../work-packages/P5-03-pages-userfields-user-entities-user-objects.md) |
| GET | `/userfield/{userfieldId}` | `GenericEntityController::UserfieldEditForm` | `userfieldform` | `userfieldform` | `(app)/userfield/[userfieldId]/page.tsx` | [P5-03](../work-packages/P5-03-pages-userfields-user-entities-user-objects.md) |
| GET | `/userentities` | `GenericEntityController::UserentitiesList` | `userentities` | `userentities` | `(app)/userentities/page.tsx` | [P5-03](../work-packages/P5-03-pages-userfields-user-entities-user-objects.md) |
| GET | `/userentity/{userentityId}` | `GenericEntityController::UserentityEditForm` | `userentityform` | `userentityform` | `(app)/userentity/[userentityId]/page.tsx` | [P5-03](../work-packages/P5-03-pages-userfields-user-entities-user-objects.md) |
| GET | `/userobjects/{userentityName}` | `GenericEntityController::UserobjectsList` | `userobjects` | `userobjects` | `(app)/userobjects/[userentityName]/page.tsx` | [P5-03](../work-packages/P5-03-pages-userfields-user-entities-user-objects.md) |
| GET | `/userobject/{userentityName}/{userobjectId}` | `GenericEntityController::UserobjectEditForm` | `userobjectform` | `userobjectform` | `(app)/userobject/[userentityName]/[userobjectId]/page.tsx` | [P5-03](../work-packages/P5-03-pages-userfields-user-entities-user-objects.md) |
| GET | `/users` | `UsersController::UsersList` | `users` | `users` | `(app)/users/page.tsx` | [P5-02](../work-packages/P5-02-pages-users-permissions-sessions-user-settings.md) |
| GET | `/user/{userId}` | `UsersController::UserEditForm` | `userform` | `userform` | `(app)/user/[userId]/page.tsx` | [P5-02](../work-packages/P5-02-pages-users-permissions-sessions-user-settings.md) |
| GET | `/user/{userId}/permissions` | `UsersController::PermissionList` | `userpermissions` | `userpermissions` | `(app)/user/[userId]/permissions/page.tsx` | [P5-02](../work-packages/P5-02-pages-users-permissions-sessions-user-settings.md) |
| GET | `/user/{userId}/sessions` | `UsersController::SessionList` | `managesessions` | `managesessions` | `(app)/user/[userId]/sessions/page.tsx` | [P5-02](../work-packages/P5-02-pages-users-permissions-sessions-user-settings.md) |
| GET | `/usersettings` | `UsersController::UserSettings` | `usersettings` | `usersettings` | `(app)/usersettings/page.tsx` | [P5-02](../work-packages/P5-02-pages-users-permissions-sessions-user-settings.md) |
| GET | `/products` | `StockController::ProductsList` | `products` | `products` | `(app)/products/page.tsx` | [P5-05](../work-packages/P5-05-pages-products-list-product-barcode-form.md) |
| GET | `/product/{productId}` | `StockController::ProductEditForm` | `productform` | `productform` | `(app)/product/[productId]/page.tsx` | [P5-06](../work-packages/P5-06-page-product-form.md) |
| GET | `/quantityunits` | `StockController::QuantityUnitsList` | `quantityunits` | `quantityunits` | `(app)/quantityunits/page.tsx` | [P5-04](../work-packages/P5-04-pages-locations-shopping-locations-product-group.md) |
| GET | `/quantityunit/{quantityunitId}` | `StockController::QuantityUnitEditForm` | `quantityunitform` | `quantityunitform` | `(app)/quantityunit/[quantityunitId]/page.tsx` | [P5-04](../work-packages/P5-04-pages-locations-shopping-locations-product-group.md) |
| GET | `/quantityunitconversion/{quConversionId}` | `StockController::QuantityUnitConversionEditForm` | `quantityunitconversionform` | `quantityunitconversionform` | `(app)/quantityunitconversion/[quConversionId]/page.tsx` | [P5-04](../work-packages/P5-04-pages-locations-shopping-locations-product-group.md) |
| GET | `/productgroups` | `StockController::ProductGroupsList` | `productgroups` | `productgroups` | `(app)/productgroups/page.tsx` | [P5-04](../work-packages/P5-04-pages-locations-shopping-locations-product-group.md) |
| GET | `/productgroup/{productGroupId}` | `StockController::ProductGroupEditForm` | `productgroupform` | `productgroupform` | `(app)/productgroup/[productGroupId]/page.tsx` | [P5-04](../work-packages/P5-04-pages-locations-shopping-locations-product-group.md) |
| GET | `/product/{productId}/grocycode` | `StockController::ProductGrocycodeImage` | — | — | `(app)/product/[productId]/grocycode/route.ts` | [P2-19b](../work-packages/P2-19b-grocycode-barcode-images-label-page.md) |
| GET | `/stockoverview` | `StockController::Overview` | `stockoverview` | `stockoverview` | `(app)/stockoverview/page.tsx` | [P5-07](../work-packages/P5-07-pages-stock-overview-stock-entries-entry-form-la.md) |
| GET | `/stockentries` | `StockController::Stockentries` | `stockentries` | `stockentries` | `(app)/stockentries/page.tsx` | [P5-07](../work-packages/P5-07-pages-stock-overview-stock-entries-entry-form-la.md) |
| GET | `/purchase` | `StockController::Purchase` | `purchase` | `purchase` | `(app)/purchase/page.tsx` | [P5-08](../work-packages/P5-08-page-purchase.md) |
| GET | `/consume` | `StockController::Consume` | `consume` | `consume` | `(app)/consume/page.tsx` | [P5-09](../work-packages/P5-09-page-consume.md) |
| GET | `/transfer` | `StockController::Transfer` | `transfer` | `transfer` | `(app)/transfer/page.tsx` | [P5-10](../work-packages/P5-10-pages-transfer-inventory.md) |
| GET | `/inventory` | `StockController::Inventory` | `inventory` | `inventory` | `(app)/inventory/page.tsx` | [P5-10](../work-packages/P5-10-pages-transfer-inventory.md) |
| GET | `/stockentry/{entryId}` | `StockController::StockEntryEditForm` | `stockentryform` | `stockentryform` | `(app)/stockentry/[entryId]/page.tsx` | [P5-07](../work-packages/P5-07-pages-stock-overview-stock-entries-entry-form-la.md) |
| GET | `/stocksettings` | `StockController::StockSettings` | `stocksettings` | `stocksettings` | `(app)/stocksettings/page.tsx` | [P5-07](../work-packages/P5-07-pages-stock-overview-stock-entries-entry-form-la.md) |
| GET | `/locations` | `StockController::LocationsList` | `locations` | `locations` | `(app)/locations/page.tsx` | [P5-04](../work-packages/P5-04-pages-locations-shopping-locations-product-group.md) |
| GET | `/location/{locationId}` | `StockController::LocationEditForm` | `locationform` | `locationform` | `(app)/location/[locationId]/page.tsx` | [P5-04](../work-packages/P5-04-pages-locations-shopping-locations-product-group.md) |
| GET | `/stockjournal` | `StockController::Journal` | `stockjournal` | `stockjournal` | `(app)/stockjournal/page.tsx` | [P5-11](../work-packages/P5-11-pages-stock-journal-journal-summary-spendings-re.md) |
| GET | `/locationcontentsheet` | `StockController::LocationContentSheet` | `locationcontentsheet` | `locationcontentsheet` | `(app)/locationcontentsheet/page.tsx` | [P5-07](../work-packages/P5-07-pages-stock-overview-stock-entries-entry-form-la.md) |
| GET | `/quantityunitpluraltesting` | `StockController::QuantityUnitPluralFormTesting` | `quantityunitpluraltesting` | `quantityunitpluraltesting` | `(app)/quantityunitpluraltesting/page.tsx` | [P5-04](../work-packages/P5-04-pages-locations-shopping-locations-product-group.md) |
| GET | `/stockjournal/summary` | `StockController::JournalSummary` | `stockjournalsummary` | `stockjournalsummary` | `(app)/stockjournal/summary/page.tsx` | [P5-11](../work-packages/P5-11-pages-stock-journal-journal-summary-spendings-re.md) |
| GET | `/productbarcodes/{productBarcodeId}` | `StockController::ProductBarcodesEditForm` | `productbarcodeform` | `productbarcodeform` | `(app)/productbarcodes/[productBarcodeId]/page.tsx` | [P5-05](../work-packages/P5-05-pages-products-list-product-barcode-form.md) |
| GET | `/stockentry/{entryId}/grocycode` | `StockController::StockEntryGrocycodeImage` | — | — | `(app)/stockentry/[entryId]/grocycode/route.ts` | [P2-19b](../work-packages/P2-19b-grocycode-barcode-images-label-page.md) |
| GET | `/stockentry/{entryId}/label` | `StockController::StockEntryGrocycodeLabel` | `stockentrylabel` | — | `(app)/stockentry/[entryId]/label/page.tsx` | [P2-19b](../work-packages/P2-19b-grocycode-barcode-images-label-page.md) |
| GET | `/quantityunitconversionsresolved` | `StockController::QuantityUnitConversionsResolved` | `quantityunitconversionsresolved` | `quantityunitconversionsresolved` | `(app)/quantityunitconversionsresolved/page.tsx` | [P5-04](../work-packages/P5-04-pages-locations-shopping-locations-product-group.md) |
| GET | `/stockreports/spendings` | `StockReportsController::Spendings` | `stockreportspendings` | `stockreportspendings` | `(app)/stockreports/spendings/page.tsx` | [P5-11](../work-packages/P5-11-pages-stock-journal-journal-summary-spendings-re.md) |
| GET | `/shoppinglocations` | `StockController::ShoppingLocationsList` | `shoppinglocations` | `shoppinglocations` | `(app)/shoppinglocations/page.tsx` | [P5-04](../work-packages/P5-04-pages-locations-shopping-locations-product-group.md) |
| GET | `/shoppinglocation/{shoppingLocationId}` | `StockController::ShoppingLocationEditForm` | `shoppinglocationform` | `shoppinglocationform` | `(app)/shoppinglocation/[shoppingLocationId]/page.tsx` | [P5-04](../work-packages/P5-04-pages-locations-shopping-locations-product-group.md) |
| GET | `/shoppinglist` | `StockController::ShoppingList` | `shoppinglist` | `shoppinglist` | `(app)/shoppinglist/page.tsx` | [P5-12](../work-packages/P5-12-pages-shopping-list-list-form-item-form-settings.md) |
| GET | `/shoppinglistitem/{itemId}` | `StockController::ShoppingListItemEditForm` | `shoppinglistitemform` | `shoppinglistitemform` | `(app)/shoppinglistitem/[itemId]/page.tsx` | [P5-12](../work-packages/P5-12-pages-shopping-list-list-form-item-form-settings.md) |
| GET | `/shoppinglist/{listId}` | `StockController::ShoppingListEditForm` | `shoppinglistform` | `shoppinglistform` | `(app)/shoppinglist/[listId]/page.tsx` | [P5-12](../work-packages/P5-12-pages-shopping-list-list-form-item-form-settings.md) |
| GET | `/shoppinglistsettings` | `StockController::ShoppingListSettings` | `shoppinglistsettings` | `shoppinglistsettings` | `(app)/shoppinglistsettings/page.tsx` | [P5-12](../work-packages/P5-12-pages-shopping-list-list-form-item-form-settings.md) |
| GET | `/recipes` | `RecipesController::Overview` | `recipes` | `recipes` | `(app)/recipes/page.tsx` | [P5-13](../work-packages/P5-13-page-recipes-overview.md) |
| GET | `/recipe/{recipeId}` | `RecipesController::RecipeEditForm` | `recipeform` | `recipeform` | `(app)/recipe/[recipeId]/page.tsx` | [P5-14](../work-packages/P5-14-pages-recipe-form-ingredient-form-recipe-setting.md) |
| GET | `/recipe/{recipeId}/pos/{recipePosId}` | `RecipesController::RecipePosEditForm` | `recipeposform` | `recipeposform` | `(app)/recipe/[recipeId]/pos/[recipePosId]/page.tsx` | [P5-14](../work-packages/P5-14-pages-recipe-form-ingredient-form-recipe-setting.md) |
| GET | `/recipessettings` | `RecipesController::RecipesSettings` | `recipessettings` | `recipessettings` | `(app)/recipessettings/page.tsx` | [P5-14](../work-packages/P5-14-pages-recipe-form-ingredient-form-recipe-setting.md) |
| GET | `/recipe/{recipeId}/grocycode` | `RecipesController::RecipeGrocycodeImage` | — | — | `(app)/recipe/[recipeId]/grocycode/route.ts` | [P2-19b](../work-packages/P2-19b-grocycode-barcode-images-label-page.md) |
| GET | `/mealplan` | `RecipesController::MealPlan` | `mealplan` | `mealplan` | `(app)/mealplan/page.tsx` | [P5-15](../work-packages/P5-15-pages-meal-plan-sections.md) |
| GET | `/mealplansections` | `RecipesController::MealPlanSectionsList` | `mealplansections` | `mealplansections` | `(app)/mealplansections/page.tsx` | [P5-15](../work-packages/P5-15-pages-meal-plan-sections.md) |
| GET | `/mealplansection/{sectionId}` | `RecipesController::MealPlanSectionEditForm` | `mealplansectionform` | `mealplansectionform` | `(app)/mealplansection/[sectionId]/page.tsx` | [P5-15](../work-packages/P5-15-pages-meal-plan-sections.md) |
| GET | `/choresoverview` | `ChoresController::Overview` | `choresoverview` | `choresoverview` | `(app)/choresoverview/page.tsx` | [P5-16](../work-packages/P5-16-pages-chores-overview-tracking-journal-list-form.md) |
| GET | `/choretracking` | `ChoresController::TrackChoreExecution` | `choretracking` | `choretracking` | `(app)/choretracking/page.tsx` | [P5-16](../work-packages/P5-16-pages-chores-overview-tracking-journal-list-form.md) |
| GET | `/choresjournal` | `ChoresController::Journal` | `choresjournal` | `choresjournal` | `(app)/choresjournal/page.tsx` | [P5-16](../work-packages/P5-16-pages-chores-overview-tracking-journal-list-form.md) |
| GET | `/chores` | `ChoresController::ChoresList` | `chores` | `chores` | `(app)/chores/page.tsx` | [P5-16](../work-packages/P5-16-pages-chores-overview-tracking-journal-list-form.md) |
| GET | `/chore/{choreId}` | `ChoresController::ChoreEditForm` | `choreform` | `choreform` | `(app)/chore/[choreId]/page.tsx` | [P5-16](../work-packages/P5-16-pages-chores-overview-tracking-journal-list-form.md) |
| GET | `/choressettings` | `ChoresController::ChoresSettings` | `choressettings` | `choressettings` | `(app)/choressettings/page.tsx` | [P5-16](../work-packages/P5-16-pages-chores-overview-tracking-journal-list-form.md) |
| GET | `/chore/{choreId}/grocycode` | `ChoresController::ChoreGrocycodeImage` | — | — | `(app)/chore/[choreId]/grocycode/route.ts` | [P2-19b](../work-packages/P2-19b-grocycode-barcode-images-label-page.md) |
| GET | `/batteriesoverview` | `BatteriesController::Overview` | `batteriesoverview` | `batteriesoverview` | `(app)/batteriesoverview/page.tsx` | [P5-17](../work-packages/P5-17-pages-batteries-overview-tracking-journal-list-f.md) |
| GET | `/batterytracking` | `BatteriesController::TrackChargeCycle` | `batterytracking` | `batterytracking` | `(app)/batterytracking/page.tsx` | [P5-17](../work-packages/P5-17-pages-batteries-overview-tracking-journal-list-f.md) |
| GET | `/batteriesjournal` | `BatteriesController::Journal` | `batteriesjournal` | `batteriesjournal` | `(app)/batteriesjournal/page.tsx` | [P5-17](../work-packages/P5-17-pages-batteries-overview-tracking-journal-list-f.md) |
| GET | `/batteries` | `BatteriesController::BatteriesList` | `batteries` | `batteries` | `(app)/batteries/page.tsx` | [P5-17](../work-packages/P5-17-pages-batteries-overview-tracking-journal-list-f.md) |
| GET | `/battery/{batteryId}` | `BatteriesController::BatteryEditForm` | `batteryform` | `batteryform` | `(app)/battery/[batteryId]/page.tsx` | [P5-17](../work-packages/P5-17-pages-batteries-overview-tracking-journal-list-f.md) |
| GET | `/batteriessettings` | `BatteriesController::BatteriesSettings` | `batteriessettings` | `batteriessettings` | `(app)/batteriessettings/page.tsx` | [P5-17](../work-packages/P5-17-pages-batteries-overview-tracking-journal-list-f.md) |
| GET | `/battery/{batteryId}/grocycode` | `BatteriesController::BatteryGrocycodeImage` | — | — | `(app)/battery/[batteryId]/grocycode/route.ts` | [P2-19](../work-packages/P2-19-grocycode-barcode-images.md) |
| GET | `/tasks` | `TasksController::Overview` | `tasks` | `tasks` | `(app)/tasks/page.tsx` | [P5-18](../work-packages/P5-18-pages-tasks-task-form-categories-settings.md) |
| GET | `/task/{taskId}` | `TasksController::TaskEditForm` | `taskform` | `taskform` | `(app)/task/[taskId]/page.tsx` | [P5-18](../work-packages/P5-18-pages-tasks-task-form-categories-settings.md) |
| GET | `/taskcategories` | `TasksController::TaskCategoriesList` | `taskcategories` | `taskcategories` | `(app)/taskcategories/page.tsx` | [P5-18](../work-packages/P5-18-pages-tasks-task-form-categories-settings.md) |
| GET | `/taskcategory/{categoryId}` | `TasksController::TaskCategoryEditForm` | `taskcategoryform` | `taskcategoryform` | `(app)/taskcategory/[categoryId]/page.tsx` | [P5-18](../work-packages/P5-18-pages-tasks-task-form-categories-settings.md) |
| GET | `/taskssettings` | `TasksController::TasksSettings` | `taskssettings` | `taskssettings` | `(app)/taskssettings/page.tsx` | [P5-18](../work-packages/P5-18-pages-tasks-task-form-categories-settings.md) |
| GET | `/equipment` | `EquipmentController::Overview` | `equipment` | `equipment` | `(app)/equipment/page.tsx` | [P5-19](../work-packages/P5-19-pages-equipment.md) |
| GET | `/equipment/{equipmentId}` | `EquipmentController::EditForm` | `equipmentform` | `equipmentform` | `(app)/equipment/[equipmentId]/page.tsx` | [P5-19](../work-packages/P5-19-pages-equipment.md) |
| GET | `/calendar` | `CalendarController::Overview` | `calendar` | `calendar` | `(app)/calendar/page.tsx` | [P5-20](../work-packages/P5-20-page-calendar.md) |
| GET | `/api` | `OpenApiController::DocumentationUi` | `openapiui` | `openapiui` | `(app)/api/page.tsx` | [P5-01](../work-packages/P5-01-pages-login-about-api-docs-api-keys-barcode-scan.md) |
| GET | `/manageapikeys` | `OpenApiController::ApiKeysList` | `manageapikeys` | `manageapikeys` | `(app)/manageapikeys/page.tsx` | [P5-01](../work-packages/P5-01-pages-login-about-api-docs-api-keys-barcode-scan.md) |
| GET | `/manageapikeys/new` | `OpenApiController::CreateNewApiKey` | — | — | `(app)/manageapikeys/new/route.ts` | [P5-01](../work-packages/P5-01-pages-login-about-api-docs-api-keys-barcode-scan.md) |

Notes:
- `POST /login` becomes a Server Action of the login page (no API compatibility needed for the HTML form).
- `/api` (Swagger UI page) lives in the `(app)` route group so it gets the app shell; API handlers live under `app/api/**`.
- `/manageapikeys/new` is a GET action (creates a key, redirects) and therefore a route handler.
- `views/components/*.blade.php` and `public/viewjs/components/*.js` map to Phase 4 components, see [frontend-components.md](frontend-components.md).
