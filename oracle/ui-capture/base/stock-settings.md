# /stocksettings

- Legacy: `StockController::StockSettings`
- Blade view: `views/stocksettings.blade.php`
- View JS: `public/viewjs/stocksettings.js`
- Source: static read of the view and JS (P0-04a). Verify against the runner screenshot where one exists.

## Visible sections
- "Presets for new products": Location, Product group, Quantity unit, Default stock entry label.
- Sections: Stock overview, Purchase, Consume, Common settings (each a list of toggles and numbers).

## Behaviour
- Settings are saved as user settings; the presets feed the product form (`productform.js`).
