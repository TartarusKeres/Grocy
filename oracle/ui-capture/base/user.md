# /user/{userId}

- Legacy: `UsersController::UserEditForm`
- Blade view: `views/userform.blade.php`
- View JS: `public/viewjs/userform.js`
- Owner: P5-02. ADR-011: the userfields block is dropped. `/user/new` is the create mode of the same page.
- Source: code (view, view JS, controller). Form fields and the password section checked on the runner.

## Layout
- Title "Edit user" (or "Create user"); fields Username (required), First name, Last name; Change password checkbox with Password and Confirm password; Picture section (file input, current picture, delete button); Save.
- Password fields are disabled until "Change password" is ticked; the checkbox is on the page in both modes. Confirm password must equal Password (checked on every keyup, via `setCustomValidity`).
- Picture: shows the current picture (`/api/files/userpictures/…`, best fit width 400) or "No picture available". The delete button hides it and shows "The current picture will be deleted on save". Choosing a file swaps the labels.

## Query parameters
- `changepw=true`: ticks Change password (enables the fields) and skips the username focus.

## Behaviour
- Save: validate, `POST users` (create) or `PUT users/{id}` with `password_base64` (base64 of the UTF-8 password); an empty password is sent as an empty string. Then the picture is uploaded to `userpictures` under a random-prefixed file name, then redirect to `/users`. A deleted picture is removed with `DELETE files/userpictures/…` and `picture_file_name` set to null.
- Enter in any input saves (keydown, same validation).
- Legacy bugs: choosing a new file after "delete picture" does not reset the delete flag (typo `DeleteUserePictureOnSave`, so the old picture is still deleted); the picture is uploaded after the user is saved, so a failed upload leaves the user changed.
