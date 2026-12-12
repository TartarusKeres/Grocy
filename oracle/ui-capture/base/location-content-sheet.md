# /locationcontentsheet

- Legacy: `StockController::LocationContentSheet`
- Blade view: `views/locationcontentsheet.blade.php`
- View JS: `public/viewjs/locationcontentsheet.js`
- Owner: P5-07.
- Source: code (view, view JS, controller). Layout, counts and the checkbox behaviour checked on the runner.

## Layout
- Title "Location Content Sheet" with a tooltip "Here you can print a page per location with the current stock, maybe to hang it there and note the consumed things on it"; checkbox "Show only in stock products" and button "Print (all locations)".
- One block per location (runner: Candy cupboard, Freezer, Fridge, Pantry, Tinned food cupboard), each with a "Print (this location)" button and a table Product, Amount, "Consumed amount / Notes" (an empty column to write in). Runner row counts including the header row: 7, 2, 13, 4, 3. Printing uses `window.print()`; print CSS shows only the chosen location (or all, one per page) with "Time of printing".

## Query parameters
- `include_out_of_stock`: any value includes products with zero stock (server side `GetCurrentStockLocationContent(include_out_of_stock)`). The checkbox is ticked by default and the parameter UNticks it (runner: with the parameter, 8,2,15,5,4 rows). Unticking adds the parameter and reloads, ticking removes it and reloads.
- Legacy label quirk: the checkbox text says "only in stock" while ticking it excludes the out-of-stock products, which is the default.
