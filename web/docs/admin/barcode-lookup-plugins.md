<!-- Owner WP: P7-04b -->

# Barcode lookup plugins

When you scan a barcode Grocy does not know (on the purchase, consume or inventory page, or with
`GET /api/stock/barcodes/external-lookup/<barcode>`), it asks a lookup plugin for the product. The
plugin returns a ready product: name, location, quantity units and optionally a picture. With
"add" the product, its barcode and the unit conversion are created in one step (permission
`MASTER_DATA_EDIT`).

## Choosing a plugin

The setting `STOCK_BARCODE_LOOKUP_PLUGIN` names the plugin ([Configuration reference](configuration.md)):

| Value                                        | Plugin                                                                                                      |
| -------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `OpenFoodFactsBarcodeLookupPlugin` (default) | [Open Food Facts](https://world.openfoodfacts.org), English product name and picture. Needs internet access |
| `DemoBarcodeLookupPlugin`                    | For testing: barcode `nothing` finds nothing, `error` fails, any other barcode invents a product            |
| any other name                               | Your own plugin, the file `<data>/plugins/<name>.mjs`                                                       |

A file in `<data>/plugins/` with a built-in's name replaces the built-in. Names may only contain
letters, digits, `_` and `-`. A missing plugin is reported on the page as
`Plugin <name> was not found` and logged.

With Docker the data directory is the `grocy-data` volume or your `GROCY_DATA` host directory, so
the plugins go in `<that directory>/plugins/`.

## Writing a plugin

A plugin is an ES module (`.mjs`) whose default export (or export named `plugin`) is an object with
a `name` and a `lookup(barcode, context)` function. `lookup` may be `async`. It returns:

- `null` when it finds nothing;
- a product object, see below;
- or throws an `Error`: the message is shown to the user.

```js
// <data>/plugins/MyShopBarcodeLookupPlugin.mjs
export default {
  name: "My shop",
  async lookup(barcode, { locations, quantityUnits, userSettings, fetch }) {
    const response = await fetch(`https://shop.example/api/ean/${encodeURIComponent(barcode)}`);
    if (response.status === 404) return null;
    if (!response.ok) throw new Error(`My shop lookup failed (${response.status})`);
    const item = await response.json();

    const presetLocation = Number(userSettings.product_presets_location_id);
    const location = locations.find((l) => l.id === presetLocation) ?? locations[0];
    const piece = quantityUnits.find((qu) => qu.name === "Piece") ?? quantityUnits[0];

    return {
      name: item.title, // required
      location_id: location.id, // required: an active location
      qu_id_purchase: piece.id, // required: an active quantity unit
      qu_id_stock: piece.id, // required
      __qu_factor_purchase_to_stock: 1, // required
      __barcode: barcode, // required
      __image_url: item.imageUrl ?? "", // optional: http(s) URL or data:image/...;base64,... URI
      // optional: any other column of the products table, e.g. description, default_best_before_days
    };
  },
};
```

Then set `GROCY_STOCK_BARCODE_LOOKUP_PLUGIN=MyShopBarcodeLookupPlugin` and restart Grocy.

**The context**

| Property        | Content                                                                                       |
| --------------- | --------------------------------------------------------------------------------------------- |
| `locations`     | Active locations, by id (`{ id, name, ... }`)                                                 |
| `quantityUnits` | Active quantity units, by id (`{ id, name, name_plural, ... }`)                               |
| `userSettings`  | All settings of the scanning user, for example `product_presets_location_id` (`-1` = none)    |
| `fetch`         | The `fetch` to use for HTTP. Use it rather than the global one, so tests can replay responses |

**Validation.** Grocy checks the result like legacy Grocy did: the required keys must be present,
`location_id` and the quantity unit ids must name active rows, and the factor must be a number. A
failed check is shown as an error. With "add", a product of the same name must not exist yet and
every other key must be a column of `products`. The picture is stored as
`<data>/storage/productpictures/<barcode>.<ext>`; a picture that cannot be fetched is skipped and
logged.

**Tips**

- Node caches modules: restart Grocy after changing a plugin.
- Plugins run with Node 26: `fetch`, `URL`, `AbortSignal.timeout()` and top-level `await` are
  available. Bare `import`s of npm packages do not resolve from the data directory; keep plugins
  self-contained or import with an absolute `file:` URL.
- Try a plugin without the UI: `GET /api/stock/barcodes/external-lookup/<barcode>` with a session
  cookie (or with authentication disabled) returns the plugin's validated result as JSON. (This
  endpoint arrives with work package P3-06.)

## Security

A plugin is ordinary server code. It runs inside the Grocy process with all its rights: the
database, the data directory, the environment (including `GROCY_MONGODB_URI`) and the network.
Install only plugins you wrote or reviewed, and keep `<data>/plugins/` writable only by you, not by
the user Grocy runs as. This is the same trust model as legacy PHP plugins.

## Porting a legacy PHP plugin

PHP plugins (`data/plugins/<Name>.php`) are not loaded. Port each one to `<data>/plugins/<Name>.mjs`
with the same name, so `STOCK_BARCODE_LOOKUP_PLUGIN` can stay as it is.

| PHP                                                                      | JavaScript                                                                |
| ------------------------------------------------------------------------ | ------------------------------------------------------------------------- |
| `class X extends BaseBarcodeLookupPlugin` with `const PLUGIN_NAME`       | `export default { name, lookup }`                                         |
| `protected function ExecuteLookup($barcode)`                             | `lookup(barcode, context)`                                                |
| `$this->Locations`, `$this->QuantityUnits`, `$this->UserSettings['key']` | `context.locations`, `context.quantityUnits`, `context.userSettings.key`  |
| `FindObjectInArrayByPropertyValue($this->Locations, 'name', 'Fridge')`   | `context.locations.find((l) => l.name === "Fridge")`                      |
| Guzzle `$client->request('GET', $url)`, `->getBody()`                    | `const r = await context.fetch(url)`, `await r.json()` / `await r.text()` |
| `return null` / `throw new \Exception('...')` / associative array        | `return null` / `throw new Error("...")` / plain object                   |

Developers: the plugin interface and the built-ins are in `src/server/plugins/barcode-lookup/`
(its `README.md` covers testing with recorded HTTP responses).
