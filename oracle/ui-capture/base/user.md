# /user/{userId}

- Legacy: `UsersController::UserEditForm`
- Blade view: `views/userform.blade.php`
- View JS: `public/viewjs/userform.js`
- Source: static read of the view and JS (P0-04a). Verify against the runner screenshot where one exists.

## Visible sections
- Form: Username, First name, Last name, password fields, user picture.
- Save button; Enter in any field submits (`userform.js`, keydown on `#user-form input`).

## Query parameters
- `changepw=true`: opens the change-password section directly (`userform.js`).

## Behaviour
- Saving validates the form, then posts via the API.
