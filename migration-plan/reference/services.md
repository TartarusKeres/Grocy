# Inventory: legacy PHP code -> owning work package

> Every public service method and every helper/middleware file has exactly one primary owner. Controllers are covered by [api-endpoints.md](api-endpoints.md) and [ui-routes.md](ui-routes.md).

## Services (`services/*.php`)

| Service | Method | Owner WP |
|---|---|---|
| `ApiKeyService` | `CreateApiKey` | P1-09 |
| `ApiKeyService` | `GetApiKeyId` | P1-09 |
| `ApiKeyService` | `GetOrCreateApiKey` | P1-09 |
| `ApiKeyService` | `GetUserByApiKey` | P1-09 |
| `ApiKeyService` | `IsValidApiKey` | P1-09 |
| `ApiKeyService` | `RemoveApiKey` | P1-09 |
| `ApplicationService` | `GetChangelog` | P2-21 |
| `ApplicationService` | `GetInstalledVersion` | P2-21 |
| `ApplicationService` | `GetSystemInfo` | P2-21 |
| `ApplicationService` | `GetSystemTime` | P2-21 |
| `BaseService` | `__construct` | n/a (DI base class) |
| `BaseService` | `GetInstance` | n/a (DI base class) |
| `BatteriesService` | `GetBatteryDetails` | P2-14 |
| `BatteriesService` | `GetCurrent` | P2-14 |
| `BatteriesService` | `TrackChargeCycle` | P2-14 |
| `BatteriesService` | `UndoChargeCycle` | P2-14 |
| `CalendarService` | `__construct` | P2-16 |
| `CalendarService` | `GetEvents` | P2-16 |
| `ChoresService` | `CalculateNextExecutionAssignment` | P2-13 |
| `ChoresService` | `GetChoreDetails` | P2-13 |
| `ChoresService` | `GetCurrent` | P2-13 |
| `ChoresService` | `TrackChore` | P2-13 |
| `ChoresService` | `UndoChoreExecution` | P2-13 |
| `ChoresService` | `MergeChores` | P2-13 |
| `DatabaseMigrationService` | `MigrateDatabase` | P1-04 (+ P7-01 importer) |
| `DatabaseService` | `ExecuteDbQuery` | P1-04 |
| `DatabaseService` | `ExecuteDbStatement` | P1-04 |
| `DatabaseService` | `GetDbChangedTime` | P1-04 |
| `DatabaseService` | `GetDbConnection` | P1-04 |
| `DatabaseService` | `GetDbConnectionRaw` | P1-04 |
| `DatabaseService` | `SetDbChangedTime` | P1-04 |
| `DatabaseService` | `GetInstance` | P1-04 |
| `DemoDataGeneratorService` | `PopulateDemoData` | P6-03 |
| `FilesService` | `__construct` | P2-18 |
| `FilesService` | `DownscaleImage` | P2-18 |
| `FilesService` | `DeleteFile` | P2-18 |
| `FilesService` | `GetFilePath` | P2-18 |
| `LocalizationService` | `__construct` | P1-10 |
| `LocalizationService` | `CheckAndAddMissingTranslationToPot` | P1-10 |
| `LocalizationService` | `GetPluralCount` | P1-10 |
| `LocalizationService` | `GetPluralDefinition` | P1-10 |
| `LocalizationService` | `GetPoAsJsonString` | P1-10 |
| `LocalizationService` | `GetPoAsJsonStringQu` | P1-10 |
| `LocalizationService` | `__n` | P1-10 |
| `LocalizationService` | `__t` | P1-10 |
| `LocalizationService` | `GetInstance` | P1-10 |
| `PrintService` | `printShoppingList` | P2-20 |
| `RecipesService` | `AddNotFulfilledProductsToShoppingList` | P2-11 |
| `RecipesService` | `ConsumeRecipe` | P2-11 |
| `RecipesService` | `GetRecipesPosResolved` | P2-10 |
| `RecipesService` | `GetRecipesResolved` | P2-10 |
| `RecipesService` | `CopyRecipe` | P2-11 |
| `SessionService` | `CreateToken` | P1-09 |
| `SessionService` | `DeleteToken` | P1-09 |
| `SessionService` | `ValidateToken` | P1-09 |
| `SessionService` | `GetUserByToken` | P1-09 |
| `SessionService` | `GetDefaultUser` | P1-09 |
| `StockService` | `AddMissingProductsToShoppingList` | P2-09 |
| `StockService` | `AddOverdueProductsToShoppingList` | P2-09 |
| `StockService` | `AddExpiredProductsToShoppingList` | P2-09 |
| `StockService` | `AddProduct` | P2-07 |
| `StockService` | `AddProductToShoppingList` | P2-09 |
| `StockService` | `CopyShoppingList` | P2-09 |
| `StockService` | `ClearShoppingList` | P2-09 |
| `StockService` | `ConsumeProduct` | P2-08 |
| `StockService` | `EditStockEntry` | P2-07 |
| `StockService` | `GetExternalBarcodeLookupPluginName` | P2-17 |
| `StockService` | `ExternalBarcodeLookup` | P2-17 |
| `StockService` | `GetCurrentStock` | P2-05 |
| `StockService` | `GetCurrentStockLocationContent` | P2-05 |
| `StockService` | `GetCurrentStockLocations` | P2-05 |
| `StockService` | `GetDueProducts` | P2-05 |
| `StockService` | `GetExpiredProducts` | P2-05 |
| `StockService` | `GetMissingProducts` | P2-05 |
| `StockService` | `GetProductDetails` | P2-05 |
| `StockService` | `GetProductIdFromBarcode` | P2-04 |
| `StockService` | `GetProductPriceHistory` | P2-06 |
| `StockService` | `GetProductStockEntries` | P2-05 |
| `StockService` | `GetLocationStockEntries` | P2-05 |
| `StockService` | `GetProductStockLocations` | P2-05 |
| `StockService` | `GetStockEntry` | P2-05 |
| `StockService` | `InventoryProduct` | P2-07 |
| `StockService` | `OpenProduct` | P2-08 |
| `StockService` | `RemoveProductFromShoppingList` | P2-09 |
| `StockService` | `GetShoppinglistInPrintableStrings` | P2-09 |
| `StockService` | `TransferProduct` | P2-08 |
| `StockService` | `UndoBooking` | P2-08 |
| `StockService` | `UndoTransaction` | P2-08 |
| `StockService` | `MergeProducts` | P2-04 |
| `StockService` | `CopyProduct` | P2-04 |
| `StockService` | `CompactStockEntries` | P2-07 |
| `TasksService` | `GetCurrent` | P2-15 |
| `TasksService` | `MarkTaskAsCompleted` | P2-15 |
| `TasksService` | `UndoTask` | P2-15 |
| `UserfieldsService` | `GetAllFields` | P2-02 |
| `UserfieldsService` | `GetAllValues` | P2-02 |
| `UserfieldsService` | `GetEntities` | P2-02 |
| `UserfieldsService` | `GetField` | P2-02 |
| `UserfieldsService` | `GetFieldTypes` | P2-02 |
| `UserfieldsService` | `GetFields` | P2-02 |
| `UserfieldsService` | `GetValues` | P2-02 |
| `UserfieldsService` | `SetValues` | P2-02 |
| `UsersService` | `CreateUser` | P2-01 |
| `UsersService` | `DeleteUser` | P2-01 |
| `UsersService` | `EditUser` | P2-01 |
| `UsersService` | `GetUserSetting` | P2-01 |
| `UsersService` | `GetUserSettings` | P2-01 |
| `UsersService` | `GetUsersAsDto` | P2-01 |
| `UsersService` | `SetUserSetting` | P2-01 |
| `UsersService` | `DeleteUserSetting` | P2-01 |

## Helpers, middleware, plugins, other PHP

| File | Owner WP |
|---|---|
| `helpers/BaseBarcodeLookupPlugin.php` | P2-17 |
| `helpers/ConfigurationValidator.php` | P1-03 |
| `helpers/Grocycode.php` | P2-19 |
| `helpers/PrerequisiteChecker.php` | P1-03 |
| `helpers/SlimBladeView.php` | n/a (React Server Components) |
| `helpers/UrlManager.php` | P1-03 (base path), P1-11 |
| `helpers/WebhookRunner.php` | P2-20 |
| `helpers/extensions.php` | P1-03 (Setting*, ExternalSettingValue), P2-01 (GetUserDisplayName), P2-18 (IsValidFileName), others inline |
| `middleware/Auth/ApiKeyAuthMiddleware.php` | P1-09 |
| `middleware/Auth/BaseAuthMiddleware.php` | P1-09 |
| `middleware/Auth/DefaultAuthMiddleware.php` | P1-09 |
| `middleware/Auth/ReverseProxyAuthMiddleware.php` | P1-09 |
| `middleware/Auth/SessionAuthMiddleware.php` | P1-09 |
| `middleware/Auth/LdapAuthMiddleware.php` | P6-02 |
| `middleware/CorsMiddleware.php` | P1-08 |
| `middleware/JsonMiddleware.php` | P1-08 |
| `middleware/LocaleMiddleware.php` | P1-10 |
| `middleware/BaseMiddleware.php` | n/a |
| `controllers/ExceptionController.php` | P1-08 (API), P1-13 (error pages) |
| `controllers/BaseController.php` | P1-13 (shared view data), P1-10 |
| `controllers/Users/User.php` | P1-09 |
| `controllers/Users/PermissionMissingException.php` | P1-08, P1-09 |
| `controllers/GrocycodeTrait.php` | P2-19 |
| `controllers/Api/BaseApiController.php` | P1-07 (query), P1-08 (responses, sanitizer) |
| `plugins/DemoBarcodeLookupPlugin.php` | P2-17 |
| `plugins/OpenFoodFactsBarcodeLookupPlugin.php` | P2-17 |
| `migrations/*.sql` | Phase 2 (logic) + P7-01 (importer prerequisite) |
| `migrations/0027.php, 0031.php, 0063.php, 8888.php` | P2-21 |
| `migrations/0144.php, 0162.php, 0240.php, 0242.php` | n/a (historic data fixes; importer requires migrated DB) |
| `app.php, public/index.php` | P1-03, P1-04, P1-08, P1-09 |
| `routes.php` | P1-02 (stubs), reference/api-endpoints.md, reference/ui-routes.md |
| `.devtools/data_generation_scripts/*.php` | P8-03 |
| `update.sh` | P7-03 |
