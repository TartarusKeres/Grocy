# /recipe/{recipeId}/pos/{recipePosId}

- Legacy: `RecipesController::RecipePosEditForm`
- Blade view: `views/recipeposform.blade.php`
- View JS: `public/viewjs/recipeposform.js`
- Release: B2 (owner P5-14).
- Source: static read of the view and JS (P0-04b). No screenshot.

## Visible sections
- Heading (`<h2>`) for the ingredient, "Create" or "Edit".
- Product picker (`ProductPicker`) and amount picker (`ProductAmountPicker`, with quantity unit).
- Fields: Variable amount (`#variable_amount`), Price (`#price`), Note (`#note`), Ingredient group (`#ingredient_group`), "Only check single unit in stock" (`#only_check_single_unit_in_stock`), "Not check stock fulfillment" (`#not_check_stock_fulfillment`), Round up (`#round_up`).
- Save button `#save-recipe-pos-button`.

## Query parameters
- `product=<id>`: pre-selects a product.
- `flow=<name>`: flow used by the product picker (for example an add flow after a scan).
- `barcode=<code>`: a barcode to look up; creates a product barcode on save if the product is unknown.

## User settings read
- `stock_decimal_places_amounts`.

## Keyboard
- Enter in an input saves (`keydown` handler, validated).
