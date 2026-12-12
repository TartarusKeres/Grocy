# /productgroup/{productGroupId}

- Legacy: `StockController::ProductGroupEditForm`
- Blade view: `views/productgroupform.blade.php`
- View JS: `public/viewjs/productgroupform.js`
- Owner: P5-04. ADR-011: the userfields block is dropped. `/productgroup/new` is the create mode of the same page.
- Source: code (view, view JS, controller). Fields checked on the runner.

## Layout
- Title "Edit product group" (create: "Create product group"); fields: Name (required), Active (checkbox, ticked by default in create mode), Description (textarea); Save.
- Name is focused on load.

## Query parameters
- `embedded`: set when opened from a dialog. This form does not read it (unlike locations and stores): after saving it always posts CloseLastModal to its parent, so only the dialog flow works; opened as a plain page, saving does nothing visible. On the runner the dialog closed and the list showed the saved description (the list reloads when the dialog closes).

## Behaviour
- Save: validate, then `POST objects/product_groups` (create) or `PUT objects/product_groups/{id}`, then close the dialog (no navigation). Errors show "Error while saving, probably this item already exists" (name is unique).
- Enter in any text input saves; Enter in the textarea inserts a newline.
