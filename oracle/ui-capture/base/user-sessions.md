# /user/{userId}/sessions

- Legacy: `UsersController::SessionList`
- Blade view: `views/managesessions.blade.php`
- View JS: `public/viewjs/managesessions.js`
- Owner: P5-02.
- Source: code (view, view JS, controller). Table, badge and relative times checked on the runner for user 1.

## Layout
- Title "Sessions" with the user name; Search input, Clear filter button.
- Table: row buttons (eye menu, delete), Token type (`access` for type 1, `remember_me` for type 2), Token hash (first 8 characters; badge "This session" on the current session), Created, Expires, Last access (each a timestamp plus relative time, "Today", "in 10 days"), Client (user agent). Sorted by Last access, newest first.
- Runner: the demo user has 2 access sessions (one carries the "This session" badge).

## Behaviour
- Delete asks "Are you sure you want to delete the selected session?" (No / Yes), then `DELETE objects/sessions/{id}`; the row fades out. Deleting "This session" is allowed and logs you out on the next request (legacy has no guard).
