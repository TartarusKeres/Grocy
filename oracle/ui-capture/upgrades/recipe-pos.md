# /recipe/{recipeId}/pos/{recipePosId}

- Legacy: `RecipesController::RecipePosEditForm`
- Blade view: `views/recipeposform.blade.php`
- View JS: `public/viewjs/recipeposform.js`
- Release: B2 (owner P5-14). `/recipe/{recipeId}/pos/new` adds an ingredient. Normally opened in a dialog from the recipe form (`?embedded`).
- Source: code. Fields checked on the runner (`/recipe/1/pos/1`, `/recipe/1/pos/new`). No screenshot.

## Layout
- Title "Add recipe ingredient" or "Edit recipe ingredient", subtitle "Recipe <recipe name>".
- Product (product picker with camera scan; create mode lists active products only).
- "Only check if any amount is in stock" (tooltip). When checked, any quantity unit may be used.
- Amount and Quantity unit (product amount picker).
- Variable amount (tooltip: shown instead of the amount, the amount still counts for stock checks).
- "Round up quantity amounts to the nearest whole number".
- "Disable stock fulfillment checking for this ingredient". In edit mode it is also checked when the product has `not_check_stock_fulfillment_for_recipes`.
- Group (`ingredient_group`, tooltip "This will be used as a headline to group ingredients together").
- Note.
- Price factor (price tracking only; required; hint "The resulting price of this ingredient will be multiplied by this factor").
- Save.

## Behaviour
- Save: `POST objects/recipes_pos` or `PUT objects/recipes_pos/{id}`, then posts `IngredientsChanged` and `CloseLastModal` to the parent window.
- Legacy bug: in create mode the product's "not check stock fulfillment for recipes" default is never copied into the checkbox. The code tests `Grocy.Mode == "create"`, but `Grocy.Mode` is the app mode (production, dev, demo), not the form mode.

## Query parameters
- `product=<id>`: preselects the product (the recipe form passes it on edit).
- `flow=InplaceAddBarcodeToExistingProduct&barcode=<code>`: product picker flow; saving also creates the product barcode (`POST objects/product_barcodes`). Other flows (`InplaceNewProductWithName`, `product-name`) belong to the shared product picker.

## Keyboard
- Enter in an input saves (after validation).
