# Inventory: configuration settings (`config-dist.php`)

> Loader/precedence: P1-03 (ADR-009). "Consumers" = WPs that must honour the setting. Comments are taken from `config-dist.php`; read the file for multi-line explanations.

| Setting | Default | Comment | Consumers |
|---|---|---|---|
| `MODE` | `'production'` |  | P1-03, P6-03 |
| `DEFAULT_LOCALE` | `'en'` |  | P1-10 |
| `CALENDAR_FIRST_DAY_OF_WEEK` | `''` |  | P4-03, P5-20 |
| `CALENDAR_SHOW_WEEK_OF_YEAR` | `true` |  | P4-03, P5-20 |
| `MEAL_PLAN_FIRST_DAY_OF_WEEK` | `''` |  | P2-12, P5-15 |
| `CURRENCY` | `'USD'` |  | P1-10 |
| `ENERGY_UNIT` | `'kcal'` |  | P1-10 |
| `BASE_PATH` | `''` |  | P1-03 (ADR-009) |
| `BASE_URL` | `'/'` |  | P1-03 (ADR-009) |
| `STOCK_BARCODE_LOOKUP_PLUGIN` | `'OpenFoodFactsBarcodeLookupPlugin'` |  | P2-17 |
| `DISABLE_URL_REWRITING` | `false` |  | P1-03 (ignored, warn) |
| `ENTRY_PAGE` | `'stock'` |  | P1-13 |
| `DISABLE_AUTH` | `false` |  | P1-09 |
| `AUTH_CLASS` | `'Grocy\Middleware\Auth\DefaultAuthMiddleware'` |  | P1-09, P7-02 |
| `REVERSE_PROXY_AUTH_HEADER` | `'REMOTE_USER'` | The name of the HTTP header which your reverse proxy uses to pass the username (on successful authentication) | P1-09 |
| `REVERSE_PROXY_AUTH_USE_ENV` | `false` | Set to true if the username is passed as an environment variable | P1-09 |
| `LDAP_ADDRESS` | `''` | Example value "ldap://vm-dc2019.local.berrnd.net" | P6-02 |
| `LDAP_BASE_DN` | `''` | Example value "DC=local,DC=berrnd,DC=net" | P6-02 |
| `LDAP_BIND_DN` | `''` | Example value "CN=grocy_bind_account,OU=service_accounts,DC=local,DC=berrnd,DC=net" | P6-02 |
| `LDAP_BIND_PW` | `''` | Password for the above account | P6-02 |
| `LDAP_USER_FILTER` | `''` | Example value "(OU=grocy_users)" | P6-02 |
| `LDAP_UID_ATTR` | `''` | Windows AD: "sAMAccountName", OpenLDAP: "uid", GLAuth: "cn" | P6-02 |
| `DEFAULT_PERMISSIONS` | `['ADMIN']` |  | P2-01 |
| `GROCYCODE_TYPE` | `'2D'` |  | P2-19 |
| `LABEL_PRINTER_WEBHOOK` | `''` | The URI that Grocy will POST to when asked to print a label | P2-20 |
| `LABEL_PRINTER_RUN_SERVER` | `true` | Whether the webhook will be called server- or client-side | P2-20, P6-01 |
| `LABEL_PRINTER_PARAMS` | `['font_family' => 'Source Sans Pro (Regular)']` | Additional parameters supplied to the webhook | P2-20 |
| `LABEL_PRINTER_HOOK_JSON` | `true` | TRUE to use JSON or FALSE to use normal POST request variables | P2-20 |
| `TPRINTER_IS_NETWORK_PRINTER` | `false` | Set to true if it's a network printer | P2-20 |
| `TPRINTER_PRINT_QUANTITY_NAME` | `true` | Set to false if you do not want to print the quantity names (related to the shopping list) | P2-20 |
| `TPRINTER_PRINT_NOTES` | `true` | Set to false if you do not want to print notes (related to the shopping list) | P2-20 |
| `TPRINTER_IP` | `'127.0.0.1'` | IP of the network printer (does only matter if it's a network printer) | P2-20 |
| `TPRINTER_PORT` | `9100` | Port of the network printer (does only matter if it's a network printer) | P2-20 |
| `TPRINTER_CONNECTOR` | `'/dev/usb/lp0'` | Printer device (does only matter if you use a locally attached printer) | P2-20 |
| `FEATURE_FLAG_STOCK` | `true` |  | P1-03 (flag), P1-13 (menu), every page/API WP of the feature |
| `FEATURE_FLAG_SHOPPINGLIST` | `true` |  | P1-03 (flag), P1-13 (menu), every page/API WP of the feature |
| `FEATURE_FLAG_RECIPES` | `true` |  | P1-03 (flag), P1-13 (menu), every page/API WP of the feature |
| `FEATURE_FLAG_CHORES` | `true` |  | P1-03 (flag), P1-13 (menu), every page/API WP of the feature |
| `FEATURE_FLAG_TASKS` | `true` |  | P1-03 (flag), P1-13 (menu), every page/API WP of the feature |
| `FEATURE_FLAG_BATTERIES` | `true` |  | P1-03 (flag), P1-13 (menu), every page/API WP of the feature |
| `FEATURE_FLAG_EQUIPMENT` | `true` |  | P1-03 (flag), P1-13 (menu), every page/API WP of the feature |
| `FEATURE_FLAG_CALENDAR` | `true` |  | P1-03 (flag), P1-13 (menu), every page/API WP of the feature |
| `FEATURE_FLAG_LABEL_PRINTER` | `false` |  | P2-20, P5-07, P5-08 |
| `FEATURE_FLAG_STOCK_PRICE_TRACKING` | `true` |  | P1-03 (flag), P1-13 (menu), every page/API WP of the feature |
| `FEATURE_FLAG_STOCK_LOCATION_TRACKING` | `true` |  | P1-03, P2-21 (8888 rule), all stock pages |
| `FEATURE_FLAG_STOCK_BEST_BEFORE_DATE_TRACKING` | `true` |  | P1-03 (flag), P1-13 (menu), every page/API WP of the feature |
| `FEATURE_FLAG_STOCK_PRODUCT_OPENED_TRACKING` | `true` |  | P1-03 (flag), P1-13 (menu), every page/API WP of the feature |
| `FEATURE_FLAG_STOCK_PRODUCT_FREEZING` | `true` |  | P1-03 (flag), P1-13 (menu), every page/API WP of the feature |
| `FEATURE_FLAG_STOCK_BEST_BEFORE_DATE_FIELD_NUMBER_PAD` | `true` | Activate the number pad in due date fields on (supported) mobile browsers | P4-03 |
| `FEATURE_FLAG_SHOPPINGLIST_MULTIPLE_LISTS` | `true` |  | P1-03 (flag), P1-13 (menu), every page/API WP of the feature |
| `FEATURE_FLAG_RECIPES_MEALPLAN` | `true` |  | P1-03 (flag), P1-13 (menu), every page/API WP of the feature |
| `FEATURE_FLAG_CHORES_ASSIGNMENTS` | `true` |  | P1-03 (flag), P1-13 (menu), every page/API WP of the feature |
| `FEATURE_FLAG_THERMAL_PRINTER` | `false` |  | P2-20, P5-12 |
| `FEATURE_FLAG_DISABLE_BROWSER_BARCODE_CAMERA_SCANNING` | `false` | Set this to true if you want to disable the ability to scan a barcode via the device camera (Browser API) | P4-10 |
| `FEATURE_FLAG_AUTO_TORCH_ON_WITH_CAMERA` | `true` | Enables the torch automatically (if the device has one) | P4-10 |

55 settings. Environment variable form: `GROCY_<SETTING>`; override file: `data/settingoverrides/<SETTING>.txt`.
