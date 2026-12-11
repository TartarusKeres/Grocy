# Inventory: REST API operations (`/api/*`)

> Source: `routes.php` (89 operations; `grocy.openapi.json` is the documented contract). Every operation must stay compatible (ADR-003).
> Route file = the Next.js route handler that implements it. Different methods of one path share one file and therefore one owner WP.
> Permissions = constants referenced in the legacy controller method (some are conditional, read the code). All operations also accept CORS preflight `OPTIONS`.

| Method | Legacy path | Legacy handler | Permissions | Route file | Owner WP |
|---|---|---|---|---|---|
| GET | `/api/openapi/specification` | `OpenApiController::DocumentationSpec` | — | `api/openapi/specification/route.ts` | [P3-01](../work-packages/P3-01-api-system-openapi.md) |
| GET | `/api/system/info` | `SystemApiController::GetSystemInfo` | — | `api/system/info/route.ts` | [P3-01](../work-packages/P3-01-api-system-openapi.md) |
| GET | `/api/system/time` | `SystemApiController::GetSystemTime` | — | `api/system/time/route.ts` | [P3-01](../work-packages/P3-01-api-system-openapi.md) |
| GET | `/api/system/db-changed-time` | `SystemApiController::GetDbChangedTime` | — | `api/system/db-changed-time/route.ts` | [P3-01](../work-packages/P3-01-api-system-openapi.md) |
| GET | `/api/system/config` | `SystemApiController::GetConfig` | — | `api/system/config/route.ts` | [P3-01](../work-packages/P3-01-api-system-openapi.md) |
| POST | `/api/system/log-missing-localization` | `SystemApiController::LogMissingLocalization` | — | `api/system/log-missing-localization/route.ts` | [P3-01](../work-packages/P3-01-api-system-openapi.md) |
| GET | `/api/system/localization-strings` | `SystemApiController::GetLocalizationStrings` | — | `api/system/localization-strings/route.ts` | [P3-01](../work-packages/P3-01-api-system-openapi.md) |
| GET | `/api/objects/{entity}` | `GenericEntityApiController::GetObjects` | — | `api/objects/[entity]/route.ts` | [P3-02](../work-packages/P3-02-api-generic-entity-endpoints-objects-userfields.md) |
| GET | `/api/objects/{entity}/{objectId}` | `GenericEntityApiController::GetObject` | — | `api/objects/[entity]/[objectId]/route.ts` | [P3-02](../work-packages/P3-02-api-generic-entity-endpoints-objects-userfields.md) |
| POST | `/api/objects/{entity}` | `GenericEntityApiController::AddObject` | ADMIN, EQUIPMENT, MASTER_DATA_EDIT, RECIPES, RECIPES_MEALPLAN, SHOPPINGLIST_ITEMS_ADD | `api/objects/[entity]/route.ts` | [P3-02](../work-packages/P3-02-api-generic-entity-endpoints-objects-userfields.md) |
| PUT | `/api/objects/{entity}/{objectId}` | `GenericEntityApiController::EditObject` | ADMIN, EQUIPMENT, MASTER_DATA_EDIT, RECIPES, RECIPES_MEALPLAN, SHOPPINGLIST_ITEMS_ADD | `api/objects/[entity]/[objectId]/route.ts` | [P3-02](../work-packages/P3-02-api-generic-entity-endpoints-objects-userfields.md) |
| DELETE | `/api/objects/{entity}/{objectId}` | `GenericEntityApiController::DeleteObject` | ADMIN, EQUIPMENT, MASTER_DATA_EDIT, RECIPES, RECIPES_MEALPLAN, SHOPPINGLIST_ITEMS_DELETE | `api/objects/[entity]/[objectId]/route.ts` | [P3-02](../work-packages/P3-02-api-generic-entity-endpoints-objects-userfields.md) |
| GET | `/api/userfields/{entity}/{objectId}` | `GenericEntityApiController::GetUserfields` | — | `api/userfields/[entity]/[objectId]/route.ts` | [P3-02](../work-packages/P3-02-api-generic-entity-endpoints-objects-userfields.md) |
| PUT | `/api/userfields/{entity}/{objectId}` | `GenericEntityApiController::SetUserfields` | MASTER_DATA_EDIT | `api/userfields/[entity]/[objectId]/route.ts` | [P3-02](../work-packages/P3-02-api-generic-entity-endpoints-objects-userfields.md) |
| PUT | `/api/files/{group}/{fileName}` | `FilesApiController::UploadFile` | — | `api/files/[group]/[fileName]/route.ts` | [P3-11](../work-packages/P3-11-api-files.md) |
| GET | `/api/files/{group}/{fileName}` | `FilesApiController::ServeFile` | — | `api/files/[group]/[fileName]/route.ts` | [P3-11](../work-packages/P3-11-api-files.md) |
| DELETE | `/api/files/{group}/{fileName}` | `FilesApiController::DeleteFile` | — | `api/files/[group]/[fileName]/route.ts` | [P3-11](../work-packages/P3-11-api-files.md) |
| GET | `/api/users` | `UsersApiController::GetUsers` | USERS_READ | `api/users/route.ts` | [P3-03](../work-packages/P3-03-api-users-user-settings.md) |
| POST | `/api/users` | `UsersApiController::CreateUser` | USERS_CREATE | `api/users/route.ts` | [P3-03](../work-packages/P3-03-api-users-user-settings.md) |
| PUT | `/api/users/{userId}` | `UsersApiController::EditUser` | USERS_EDIT, USERS_EDIT_SELF | `api/users/[userId]/route.ts` | [P3-03](../work-packages/P3-03-api-users-user-settings.md) |
| DELETE | `/api/users/{userId}` | `UsersApiController::DeleteUser` | USERS_EDIT | `api/users/[userId]/route.ts` | [P3-03](../work-packages/P3-03-api-users-user-settings.md) |
| GET | `/api/users/{userId}/permissions` | `UsersApiController::ListPermissions` | ADMIN | `api/users/[userId]/permissions/route.ts` | [P3-03](../work-packages/P3-03-api-users-user-settings.md) |
| POST | `/api/users/{userId}/permissions` | `UsersApiController::AddPermission` | ADMIN | `api/users/[userId]/permissions/route.ts` | [P3-03](../work-packages/P3-03-api-users-user-settings.md) |
| PUT | `/api/users/{userId}/permissions` | `UsersApiController::SetPermissions` | ADMIN | `api/users/[userId]/permissions/route.ts` | [P3-03](../work-packages/P3-03-api-users-user-settings.md) |
| GET | `/api/user` | `UsersApiController::CurrentUser` | — | `api/user/route.ts` | [P3-03](../work-packages/P3-03-api-users-user-settings.md) |
| GET | `/api/user/settings` | `UsersApiController::GetUserSettings` | — | `api/user/settings/route.ts` | [P3-03](../work-packages/P3-03-api-users-user-settings.md) |
| GET | `/api/user/settings/{settingKey}` | `UsersApiController::GetUserSetting` | — | `api/user/settings/[settingKey]/route.ts` | [P3-03](../work-packages/P3-03-api-users-user-settings.md) |
| PUT | `/api/user/settings/{settingKey}` | `UsersApiController::SetUserSetting` | — | `api/user/settings/[settingKey]/route.ts` | [P3-03](../work-packages/P3-03-api-users-user-settings.md) |
| DELETE | `/api/user/settings/{settingKey}` | `UsersApiController::DeleteUserSetting` | — | `api/user/settings/[settingKey]/route.ts` | [P3-03](../work-packages/P3-03-api-users-user-settings.md) |
| GET | `/api/stock` | `StockApiController::CurrentStock` | — | `api/stock/route.ts` | [P3-04](../work-packages/P3-04-api-stock-reads-stock-entry.md) |
| GET | `/api/stock/entry/{entryId}` | `StockApiController::StockEntry` | — | `api/stock/entry/[entryId]/route.ts` | [P3-04](../work-packages/P3-04-api-stock-reads-stock-entry.md) |
| PUT | `/api/stock/entry/{entryId}` | `StockApiController::EditStockEntry` | STOCK_EDIT | `api/stock/entry/[entryId]/route.ts` | [P3-04](../work-packages/P3-04-api-stock-reads-stock-entry.md) |
| GET | `/api/stock/volatile` | `StockApiController::CurrentVolatileStock` | — | `api/stock/volatile/route.ts` | [P3-04](../work-packages/P3-04-api-stock-reads-stock-entry.md) |
| GET | `/api/stock/products/{productId}` | `StockApiController::ProductDetails` | — | `api/stock/products/[productId]/route.ts` | [P3-04](../work-packages/P3-04-api-stock-reads-stock-entry.md) |
| GET | `/api/stock/products/{productId}/entries` | `StockApiController::ProductStockEntries` | — | `api/stock/products/[productId]/entries/route.ts` | [P3-04](../work-packages/P3-04-api-stock-reads-stock-entry.md) |
| GET | `/api/stock/products/{productId}/locations` | `StockApiController::ProductStockLocations` | — | `api/stock/products/[productId]/locations/route.ts` | [P3-04](../work-packages/P3-04-api-stock-reads-stock-entry.md) |
| GET | `/api/stock/products/{productId}/price-history` | `StockApiController::ProductPriceHistory` | — | `api/stock/products/[productId]/price-history/route.ts` | [P3-04](../work-packages/P3-04-api-stock-reads-stock-entry.md) |
| POST | `/api/stock/products/{productId}/add` | `StockApiController::AddProduct` | STOCK_PURCHASE | `api/stock/products/[productId]/add/route.ts` | [P3-05](../work-packages/P3-05-api-stock-bookings-undo-merge-copy.md) |
| POST | `/api/stock/products/{productId}/consume` | `StockApiController::ConsumeProduct` | STOCK_CONSUME | `api/stock/products/[productId]/consume/route.ts` | [P3-05](../work-packages/P3-05-api-stock-bookings-undo-merge-copy.md) |
| POST | `/api/stock/products/{productId}/transfer` | `StockApiController::TransferProduct` | STOCK_TRANSFER | `api/stock/products/[productId]/transfer/route.ts` | [P3-05](../work-packages/P3-05-api-stock-bookings-undo-merge-copy.md) |
| POST | `/api/stock/products/{productId}/inventory` | `StockApiController::InventoryProduct` | STOCK_INVENTORY | `api/stock/products/[productId]/inventory/route.ts` | [P3-05](../work-packages/P3-05-api-stock-bookings-undo-merge-copy.md) |
| POST | `/api/stock/products/{productId}/open` | `StockApiController::OpenProduct` | STOCK_OPEN | `api/stock/products/[productId]/open/route.ts` | [P3-05](../work-packages/P3-05-api-stock-bookings-undo-merge-copy.md) |
| POST | `/api/stock/products/{productIdToKeep}/merge/{productIdToRemove}` | `StockApiController::MergeProducts` | STOCK_EDIT | `api/stock/products/[productId]/merge/[productIdToRemove]/route.ts` | [P3-05](../work-packages/P3-05-api-stock-bookings-undo-merge-copy.md) |
| POST | `/api/stock/products/{productId}/copy` | `StockApiController::CopyProduct` | STOCK_EDIT | `api/stock/products/[productId]/copy/route.ts` | [P3-05](../work-packages/P3-05-api-stock-bookings-undo-merge-copy.md) |
| GET | `/api/stock/products/by-barcode/{barcode}` | `StockApiController::ProductDetailsByBarcode` | — | `api/stock/products/by-barcode/[barcode]/route.ts` | [P3-04](../work-packages/P3-04-api-stock-reads-stock-entry.md) |
| POST | `/api/stock/products/by-barcode/{barcode}/add` | `StockApiController::AddProductByBarcode` | — | `api/stock/products/by-barcode/[barcode]/add/route.ts` | [P3-05](../work-packages/P3-05-api-stock-bookings-undo-merge-copy.md) |
| POST | `/api/stock/products/by-barcode/{barcode}/consume` | `StockApiController::ConsumeProductByBarcode` | — | `api/stock/products/by-barcode/[barcode]/consume/route.ts` | [P3-05](../work-packages/P3-05-api-stock-bookings-undo-merge-copy.md) |
| POST | `/api/stock/products/by-barcode/{barcode}/transfer` | `StockApiController::TransferProductByBarcode` | — | `api/stock/products/by-barcode/[barcode]/transfer/route.ts` | [P3-05](../work-packages/P3-05-api-stock-bookings-undo-merge-copy.md) |
| POST | `/api/stock/products/by-barcode/{barcode}/inventory` | `StockApiController::InventoryProductByBarcode` | — | `api/stock/products/by-barcode/[barcode]/inventory/route.ts` | [P3-05](../work-packages/P3-05-api-stock-bookings-undo-merge-copy.md) |
| POST | `/api/stock/products/by-barcode/{barcode}/open` | `StockApiController::OpenProductByBarcode` | — | `api/stock/products/by-barcode/[barcode]/open/route.ts` | [P3-05](../work-packages/P3-05-api-stock-bookings-undo-merge-copy.md) |
| GET | `/api/stock/locations/{locationId}/entries` | `StockApiController::LocationStockEntries` | — | `api/stock/locations/[locationId]/entries/route.ts` | [P3-04](../work-packages/P3-04-api-stock-reads-stock-entry.md) |
| GET | `/api/stock/bookings/{bookingId}` | `StockApiController::StockBooking` | — | `api/stock/bookings/[bookingId]/route.ts` | [P3-04](../work-packages/P3-04-api-stock-reads-stock-entry.md) |
| POST | `/api/stock/bookings/{bookingId}/undo` | `StockApiController::UndoBooking` | STOCK_EDIT | `api/stock/bookings/[bookingId]/undo/route.ts` | [P3-05](../work-packages/P3-05-api-stock-bookings-undo-merge-copy.md) |
| GET | `/api/stock/transactions/{transactionId}` | `StockApiController::StockTransactions` | — | `api/stock/transactions/[transactionId]/route.ts` | [P3-04](../work-packages/P3-04-api-stock-reads-stock-entry.md) |
| POST | `/api/stock/transactions/{transactionId}/undo` | `StockApiController::UndoTransaction` | STOCK_EDIT | `api/stock/transactions/[transactionId]/undo/route.ts` | [P3-05](../work-packages/P3-05-api-stock-bookings-undo-merge-copy.md) |
| GET | `/api/stock/barcodes/external-lookup/{barcode}` | `StockApiController::ExternalBarcodeLookup` | MASTER_DATA_EDIT | `api/stock/barcodes/external-lookup/[barcode]/route.ts` | [P3-06](../work-packages/P3-06-api-printing-external-barcode-lookup.md) |
| GET | `/api/stock/products/{productId}/printlabel` | `StockApiController::ProductPrintLabel` | — | `api/stock/products/[productId]/printlabel/route.ts` | [P3-06](../work-packages/P3-06-api-printing-external-barcode-lookup.md) |
| GET | `/api/stock/entry/{entryId}/printlabel` | `StockApiController::StockEntryPrintLabel` | — | `api/stock/entry/[entryId]/printlabel/route.ts` | [P3-06](../work-packages/P3-06-api-printing-external-barcode-lookup.md) |
| POST | `/api/stock/shoppinglist/add-missing-products` | `StockApiController::AddMissingProductsToShoppingList` | SHOPPINGLIST_ITEMS_ADD | `api/stock/shoppinglist/add-missing-products/route.ts` | [P3-07](../work-packages/P3-07-api-shopping-list.md) |
| POST | `/api/stock/shoppinglist/add-overdue-products` | `StockApiController::AddOverdueProductsToShoppingList` | SHOPPINGLIST_ITEMS_ADD | `api/stock/shoppinglist/add-overdue-products/route.ts` | [P3-07](../work-packages/P3-07-api-shopping-list.md) |
| POST | `/api/stock/shoppinglist/add-expired-products` | `StockApiController::AddExpiredProductsToShoppingList` | SHOPPINGLIST_ITEMS_ADD | `api/stock/shoppinglist/add-expired-products/route.ts` | [P3-07](../work-packages/P3-07-api-shopping-list.md) |
| POST | `/api/stock/shoppinglist/copy` | `StockApiController::CopyShoppingList` | SHOPPINGLIST_ITEMS_ADD | `api/stock/shoppinglist/copy/route.ts` | [P3-07](../work-packages/P3-07-api-shopping-list.md) |
| POST | `/api/stock/shoppinglist/clear` | `StockApiController::ClearShoppingList` | SHOPPINGLIST_ITEMS_DELETE | `api/stock/shoppinglist/clear/route.ts` | [P3-07](../work-packages/P3-07-api-shopping-list.md) |
| POST | `/api/stock/shoppinglist/add-product` | `StockApiController::AddProductToShoppingList` | SHOPPINGLIST_ITEMS_ADD | `api/stock/shoppinglist/add-product/route.ts` | [P3-07](../work-packages/P3-07-api-shopping-list.md) |
| POST | `/api/stock/shoppinglist/remove-product` | `StockApiController::RemoveProductFromShoppingList` | SHOPPINGLIST_ITEMS_DELETE | `api/stock/shoppinglist/remove-product/route.ts` | [P3-07](../work-packages/P3-07-api-shopping-list.md) |
| POST | `/api/recipes/{recipeId}/add-not-fulfilled-products-to-shoppinglist` | `RecipesApiController::AddNotFulfilledProductsToShoppingList` | SHOPPINGLIST_ITEMS_ADD | `api/recipes/[recipeId]/add-not-fulfilled-products-to-shoppinglist/route.ts` | [P3-08](../work-packages/P3-08-api-recipes.md) |
| GET | `/api/recipes/{recipeId}/fulfillment` | `RecipesApiController::GetRecipeFulfillment` | — | `api/recipes/[recipeId]/fulfillment/route.ts` | [P3-08](../work-packages/P3-08-api-recipes.md) |
| POST | `/api/recipes/{recipeId}/consume` | `RecipesApiController::ConsumeRecipe` | STOCK_CONSUME | `api/recipes/[recipeId]/consume/route.ts` | [P3-08](../work-packages/P3-08-api-recipes.md) |
| GET | `/api/recipes/fulfillment` | `RecipesApiController::GetRecipeFulfillment` | — | `api/recipes/fulfillment/route.ts` | [P3-08](../work-packages/P3-08-api-recipes.md) |
| POST | `/api/recipes/{recipeId}/copy` | `RecipesApiController::CopyRecipe` | — | `api/recipes/[recipeId]/copy/route.ts` | [P3-08](../work-packages/P3-08-api-recipes.md) |
| GET | `/api/recipes/{recipeId}/printlabel` | `RecipesApiController::RecipePrintLabel` | — | `api/recipes/[recipeId]/printlabel/route.ts` | [P3-06](../work-packages/P3-06-api-printing-external-barcode-lookup.md) |
| GET | `/api/chores` | `ChoresApiController::Current` | — | `api/chores/route.ts` | [P3-09](../work-packages/P3-09-api-chores.md) |
| GET | `/api/chores/{choreId}` | `ChoresApiController::ChoreDetails` | — | `api/chores/[choreId]/route.ts` | [P3-09](../work-packages/P3-09-api-chores.md) |
| POST | `/api/chores/{choreId}/execute` | `ChoresApiController::TrackChoreExecution` | CHORE_TRACK_EXECUTION | `api/chores/[choreId]/execute/route.ts` | [P3-09](../work-packages/P3-09-api-chores.md) |
| POST | `/api/chores/executions/{executionId}/undo` | `ChoresApiController::UndoChoreExecution` | CHORE_UNDO_EXECUTION | `api/chores/executions/[executionId]/undo/route.ts` | [P3-09](../work-packages/P3-09-api-chores.md) |
| POST | `/api/chores/executions/calculate-next-assignments` | `ChoresApiController::CalculateNextExecutionAssignments` | — | `api/chores/executions/calculate-next-assignments/route.ts` | [P3-09](../work-packages/P3-09-api-chores.md) |
| GET | `/api/chores/{choreId}/printlabel` | `ChoresApiController::ChorePrintLabel` | — | `api/chores/[choreId]/printlabel/route.ts` | [P3-06](../work-packages/P3-06-api-printing-external-barcode-lookup.md) |
| POST | `/api/chores/{choreIdToKeep}/merge/{choreIdToRemove}` | `ChoresApiController::MergeChores` | MASTER_DATA_EDIT | `api/chores/[choreId]/merge/[choreIdToRemove]/route.ts` | [P3-09](../work-packages/P3-09-api-chores.md) |
| GET | `/api/print/shoppinglist/thermal` | `PrintApiController::PrintShoppingListThermal` | SHOPPINGLIST | `api/print/shoppinglist/thermal/route.ts` | [P3-06](../work-packages/P3-06-api-printing-external-barcode-lookup.md) |
| GET | `/api/batteries` | `BatteriesApiController::Current` | — | `api/batteries/route.ts` | [P3-10](../work-packages/P3-10-api-batteries-tasks.md) |
| GET | `/api/batteries/{batteryId}` | `BatteriesApiController::BatteryDetails` | — | `api/batteries/[batteryId]/route.ts` | [P3-10](../work-packages/P3-10-api-batteries-tasks.md) |
| POST | `/api/batteries/{batteryId}/charge` | `BatteriesApiController::TrackChargeCycle` | BATTERIES_TRACK_CHARGE_CYCLE | `api/batteries/[batteryId]/charge/route.ts` | [P3-10](../work-packages/P3-10-api-batteries-tasks.md) |
| POST | `/api/batteries/charge-cycles/{chargeCycleId}/undo` | `BatteriesApiController::UndoChargeCycle` | BATTERIES_UNDO_CHARGE_CYCLE | `api/batteries/charge-cycles/[chargeCycleId]/undo/route.ts` | [P3-10](../work-packages/P3-10-api-batteries-tasks.md) |
| GET | `/api/batteries/{batteryId}/printlabel` | `BatteriesApiController::BatteryPrintLabel` | — | `api/batteries/[batteryId]/printlabel/route.ts` | [P3-06](../work-packages/P3-06-api-printing-external-barcode-lookup.md) |
| GET | `/api/tasks` | `TasksApiController::Current` | — | `api/tasks/route.ts` | [P3-10](../work-packages/P3-10-api-batteries-tasks.md) |
| POST | `/api/tasks/{taskId}/complete` | `TasksApiController::MarkTaskAsCompleted` | TASKS_MARK_COMPLETED | `api/tasks/[taskId]/complete/route.ts` | [P3-10](../work-packages/P3-10-api-batteries-tasks.md) |
| POST | `/api/tasks/{taskId}/undo` | `TasksApiController::UndoTask` | TASKS_UNDO_EXECUTION | `api/tasks/[taskId]/undo/route.ts` | [P3-10](../work-packages/P3-10-api-batteries-tasks.md) |
| GET | `/api/calendar/ical` | `CalendarApiController::Ical` | — | `api/calendar/ical/route.ts` | [P3-13](../work-packages/P3-13-api-calendar-ical.md) |
| GET | `/api/calendar/ical/sharing-link` | `CalendarApiController::IcalSharingLink` | — | `api/calendar/ical/sharing-link/route.ts` | [P3-13](../work-packages/P3-13-api-calendar-ical.md) |

Additional files owned by P1-08: `api/[...notFound]/route.ts` (JSON 404 for unknown API paths).

Auth per route: session cookie or API key (`GROCY-API-KEY` header or query parameter). `/api/calendar/ical` additionally accepts `?secret=<special-purpose key>`.
