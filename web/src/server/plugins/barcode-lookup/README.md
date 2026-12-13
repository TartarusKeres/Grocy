# Barcode lookup plugins

Port of the legacy `plugins/*BarcodeLookupPlugin.php` (WP P2-17). The setting
`STOCK_BARCODE_LOOKUP_PLUGIN` names the plugin, with the legacy names:

| Name                                         | Plugin                                                                              |
| -------------------------------------------- | ----------------------------------------------------------------------------------- |
| `OpenFoodFactsBarcodeLookupPlugin` (default) | `open-food-facts.ts`: OpenFoodFacts v2 API, English product name                    |
| `DemoBarcodeLookupPlugin`                    | `demo.ts`: `nothing` finds nothing, `error` throws, anything else invents a product |
| anything else                                | a user plugin `<GROCY_DATAPATH>/plugins/<name>.mjs`                                 |

A user plugin with the name of a built-in replaces it. Names may only contain letters, digits,
`_` and `-`.

## Writing a user plugin

An ES module that exports (default, or as `plugin`) an object with a `name` and a `lookup`
function. `lookup` may be async.

```js
// data/plugins/MyBarcodeLookupPlugin.mjs
export default {
  name: "My lookup",
  async lookup(barcode, { locations, quantityUnits, userSettings, fetch }) {
    const response = await fetch(`https://example.org/api/${encodeURIComponent(barcode)}`);
    if (response.status === 404) return null; // nothing found
    if (!response.ok) throw new Error(`Lookup failed (${response.status})`); // shown to the user
    const data = await response.json();
    const piece = quantityUnits.find((qu) => qu.name === "Piece") ?? quantityUnits[0];
    return {
      // Required product columns (see the products table for all others)
      name: data.title,
      location_id: locations[0].id, // must be an active location
      qu_id_purchase: piece.id, // must be an active quantity unit
      qu_id_stock: piece.id,
      // Required virtual properties
      __qu_factor_purchase_to_stock: 1,
      __barcode: barcode,
      // Optional: http(s) URL or data:image/...;base64 URI, saved as the product picture
      __image_url: data.image ?? "",
    };
  },
};
```

- `locations` / `quantityUnits`: the active rows, id order. `userSettings`: all settings of the
  current user (for example `product_presets_location_id`, `-1` = none). `fetch`: use it for HTTP
  (tests inject recorded responses through it).
- The output is validated exactly like legacy `BaseBarcodeLookupPlugin::Lookup`; any other key must
  be a `products` column.
- Modules are cached by Node: restart the server after changing a plugin.

## Security

A user plugin is ordinary server code: it runs inside the Grocy server process with all its rights
(database, files in the data directory, environment variables, network). Only install plugins you
wrote or reviewed, and keep `<GROCY_DATAPATH>/plugins/` writable by the Grocy user only. This is the
same trust model as legacy PHP plugins.

## Migrating a legacy PHP plugin

PHP plugins (`data/plugins/<Name>.php`) cannot be loaded; a `.php` file alone is reported as
`Plugin <Name> was not found` and logged. Port it to `data/plugins/<Name>.mjs` (same name, so the
setting can stay):

| PHP                                                                      | JavaScript                                                               |
| ------------------------------------------------------------------------ | ------------------------------------------------------------------------ |
| `class X extends BaseBarcodeLookupPlugin` + `PLUGIN_NAME`                | `export default { name, lookup }`                                        |
| `protected function ExecuteLookup($barcode)`                             | `lookup(barcode, context)`                                               |
| `$this->Locations`, `$this->QuantityUnits`, `$this->UserSettings['key']` | `context.locations`, `context.quantityUnits`, `context.userSettings.key` |
| `FindObjectInArrayByPropertyValue($this->Locations, 'name', 'Fridge')`   | `context.locations.find((l) => l.name === "Fridge")`                     |
| Guzzle `$client->request('GET', $url)`                                   | `await context.fetch(url)`                                               |
| `return null` / `throw new \Exception('...')` / associative array        | `return null` / `throw new Error("...")` / plain object                  |
