<!-- Owner WP: P7-04b -->

# Authentication

Grocy has three ways to decide who a request belongs to. Pick one with the settings below (where
to set them: [Configuration reference](configuration.md)). Every page and every `/api` request goes
through the same check; there are no API keys.

| Mode              | Settings                                                         | Use it when                                                          |
| ----------------- | ---------------------------------------------------------------- | -------------------------------------------------------------------- |
| Login form        | `AUTH_CLASS=default` (the default)                               | Grocy is reached directly, or the proxy does no sign-in              |
| Reverse proxy     | `AUTH_CLASS=reverse-proxy`, `REVERSE_PROXY_AUTH_HEADER=<header>` | A proxy with single sign-on (Authelia, Authentik, oauth2-proxy, ...) |
| No authentication | `DISABLE_AUTH=true`                                              | A trusted single-household network, or for testing                   |

`MODE` `dev` and `prerelease` also skip authentication, like `DISABLE_AUTH`.

## Login form

A fresh database has one user, `admin` with password `admin`, as in legacy Grocy. Sign in at
`/login` and change the password at once under **Manage users** (`/users`). Passwords are
stored as bcrypt hashes.

- Signing in sets an `HttpOnly`, `SameSite=Lax` session cookie that ends with the browser session.
  **Stay logged in** adds a remember-me cookie that lasts 180 days and is renewed while it is used.
- `/logout` ends the session. A user's sessions are listed at `/user/<id>/sessions`, where each one can be
  deleted.
- Pages without a session cookie redirect to `/login`; `/api` requests without one answer 401.
- Serve Grocy over HTTPS (through your proxy) so the cookie cannot be read on the network.

Until the login page is finished (work package P5-01), use one of the other two modes; see
[First sign-in](../deploy.md#2-first-sign-in).

## Reverse-proxy authentication

The proxy signs the user in and passes the username in a request header. Grocy trusts that header,
finds the user by name and creates unknown users with no password and the permissions in
`DEFAULT_PERMISSIONS` (default `ADMIN`; for example `STOCK,SHOPPINGLIST` for limited users).

```sh
GROCY_AUTH_CLASS=reverse-proxy
GROCY_REVERSE_PROXY_AUTH_HEADER=Remote-User   # Authelia/Authentik: Remote-User; oauth2-proxy: X-Forwarded-User
```

- **Never expose Grocy's own port** in this mode: anyone who reaches it can send the header and
  become any user. With Docker, remove the `ports:` entry and attach the container to the proxy's
  network only.
- A request without the header fails with HTTP 500 and the message
  `ReverseProxyAuthMiddleware: <header> header is missing or invalid` (legacy behaviour). Set
  `GROCY_AUTH_CLASS` in the environment, not in `config.json`: the container healthcheck reads it.
- `REVERSE_PROXY_AUTH_USE_ENV=true` reads a server environment variable of that name instead of a
  header. It only makes sense when something in front of Node sets per-request environment
  variables; normally leave it off.
- The legacy class names `Grocy\Middleware\Auth\DefaultAuthMiddleware` and
  `Grocy\Middleware\Auth\ReverseProxyAuthMiddleware` are accepted, so an old `AUTH_CLASS` keeps
  working. Any other value stops Grocy with `Configured AUTH_CLASS "..." does not exist`.

Test it: `curl -H 'Remote-User: alice' http://localhost:8080/stockoverview` answers 200 and the user
`alice` appears under **Manage users**.

Docker example with Traefik and Authelia: the commented block in `docker-compose.yml`, plus
[Deploying Grocy, section 4](../deploy.md#4-authentication-and-reverse-proxy).

## No authentication

`DISABLE_AUTH=true`: no login, every request acts as the first user (the one with the lowest id).
Anyone who can reach the port has full access.

**Locked out?** Start once with `GROCY_DISABLE_AUTH=true`, reset the password under **Manage
users**, then remove the variable and restart.

## Users and permissions

Users are managed under **Manage users** (permission `USERS`). Permissions form a tree: holding a
permission grants everything below it.

| Permission         | Grants                                                                                                |
| ------------------ | ----------------------------------------------------------------------------------------------------- |
| `ADMIN`            | Everything                                                                                            |
| `USERS`            | `USERS_CREATE` > `USERS_EDIT` > `USERS_READ`: manage other users                                      |
| `USERS_EDIT_SELF`  | Change your own user (name, password, picture)                                                        |
| `STOCK`            | `STOCK_PURCHASE`, `STOCK_CONSUME`, `STOCK_INVENTORY`, `STOCK_TRANSFER`, `STOCK_OPEN`, `STOCK_EDIT`    |
| `SHOPPINGLIST`     | `SHOPPINGLIST_ITEMS_ADD`, `SHOPPINGLIST_ITEMS_DELETE`                                                 |
| `RECIPES`          | `RECIPES_MEALPLAN`                                                                                    |
| `CHORES`           | `CHORE_TRACK_EXECUTION`, `CHORE_UNDO_EXECUTION`                                                       |
| `MASTER_DATA_EDIT` | Products, locations, quantity units and other master data; also adding products from a barcode lookup |

A user without a permission does not see the matching menu entries; the API answers 403.
