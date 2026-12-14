<!-- Owner WP: P7-04a -->

# Deploying Grocy on a home server

This page gets the base version running with Docker Compose: the Grocy app plus MongoDB as a
single-node replica set (Grocy needs transactions, and MongoDB only has them on a replica set).
Details on the image and the helper commands: [`docker/README.md`](../docker/README.md).

## Requirements

- Docker Engine with the Compose plugin 2.17 or newer (`docker compose version`); the build
  uses a second build context for `version.json` and `changelog/`.
- About 1 GB of disk for the images, plus your data.
- A Git checkout of this repository. Every command below runs from its `web/` directory.

## 1. Install

```sh
git clone <this repository> grocy && cd grocy/web
cp docker/env.example docker/.env      # optional: Grocy settings, see section 3
docker compose up -d --build           # first build takes a few minutes
docker compose ps                      # both services should become "healthy"
```

Open `http://<server>:8080`. On the first start the `mongo` healthcheck initiates the replica
set `rs0`; the app waits for it. Collections and indexes are created on the first request.

Compose variables go in the shell or in `web/.env` (not `docker/.env`):

| Variable                  | Default             | Meaning                                                                                                                                                                 |
| ------------------------- | ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GROCY_PORT`              | `8080`              | Host port                                                                                                                                                               |
| `GROCY_DATA`              | volume `grocy-data` | Data directory (`config.json`, `settingoverrides/`, `storage/`, `backups/`). A host path such as `./data` works if `GROCY_UID` can write to it (`chown 1000:1000 data`) |
| `GROCY_UID` / `GROCY_GID` | `1000`              | User the app runs as                                                                                                                                                    |
| `GROCY_BASE_PATH`         | empty               | Serve under a sub-path such as `/grocy`. Build time: run `docker compose up -d --build` after changing it                                                               |
| `GROCY_MONGODB_URI`       | bundled `mongo`     | Use your own MongoDB instead (must be a replica set)                                                                                                                    |
| `GROCY_IMAGE`             | `grocy-web:latest`  | Image name and tag                                                                                                                                                      |
| `TZ`                      | `UTC`               | Time zone of the app. Set it (e.g. `Europe/Berlin`): due dates are local dates                                                                                          |

## 2. First sign-in

On first start, a fresh database gets the user `admin` with password `admin`, like legacy
Grocy. Open the app, sign in on the login page, then change the password under
**Manage users**.

Reverse-proxy authentication and `GROCY_DISABLE_AUTH=true` (section 4) skip the login page.

## 3. Configuration

Settings are the legacy `config.php` settings. Set each one as `GROCY_<NAME>` in `docker/.env`,
then apply with `docker compose up -d`. Precedence, highest first:

1. `<data>/settingoverrides/<NAME>.txt` (one value per file)
2. `GROCY_<NAME>` environment variables
3. `<data>/config.json` (`{"CURRENCY": "EUR"}`)
4. the defaults below

Values: `true`/`false` for switches, lists as `ADMIN,STOCK` or a JSON array. With an invalid
value every page fails with an error; `docker compose logs grocy` names the setting.

| Setting (`GROCY_` + name)                              | Default                            | Meaning                                                                 |
| ------------------------------------------------------ | ---------------------------------- | ----------------------------------------------------------------------- |
| `MODE`                                                 | `production`                       | `production`; `dev` and `prerelease` skip authentication                |
| `CURRENCY`                                             | `USD`                              | ISO 4217 code used for prices                                           |
| `ENERGY_UNIT`                                          | `kcal`                             | Unit shown for product energy                                           |
| `ENTRY_PAGE`                                           | `stock`                            | Start page: `stock`, `shoppinglist`, `recipes`, `chores`, `mealplan`    |
| `CALENDAR_FIRST_DAY_OF_WEEK`                           | empty                              | First day in date pickers, `0` (Sunday) to `6`; empty = locale          |
| `MEAL_PLAN_FIRST_DAY_OF_WEEK`                          | empty                              | First day of the meal plan week, `-1` (today) to `6`; empty = locale    |
| `STOCK_BARCODE_LOOKUP_PLUGIN`                          | `OpenFoodFactsBarcodeLookupPlugin` | Barcode lookup used for unknown barcodes                                |
| `DISABLE_AUTH`                                         | `false`                            | `true` = no login, everyone acts as the first user                      |
| `AUTH_CLASS`                                           | `default`                          | `default` (login form) or `reverse-proxy` (legacy class names work too) |
| `REVERSE_PROXY_AUTH_HEADER`                            | `REMOTE_USER`                      | Header (or variable) holding the username                               |
| `REVERSE_PROXY_AUTH_USE_ENV`                           | `false`                            | Read the username from the server environment instead of a header       |
| `REVERSE_PROXY_AUTH_TRUSTED_PROXIES`                   | empty                              | Proxy addresses/CIDR ranges allowed to send the header (section 4)      |
| `DEFAULT_PERMISSIONS`                                  | `ADMIN`                            | Permissions of users created by reverse-proxy authentication            |
| `FEATURE_FLAG_STOCK`                                   | `true`                             | Stock (products, purchase, consume, inventory)                          |
| `FEATURE_FLAG_SHOPPINGLIST`                            | `true`                             | Shopping list                                                           |
| `FEATURE_FLAG_SHOPPINGLIST_MULTIPLE_LISTS`             | `true`                             | More than one shopping list                                             |
| `FEATURE_FLAG_RECIPES`                                 | `true`                             | Recipes                                                                 |
| `FEATURE_FLAG_RECIPES_MEALPLAN`                        | `true`                             | Meal plan                                                               |
| `FEATURE_FLAG_CHORES`                                  | `true`                             | Chores                                                                  |
| `FEATURE_FLAG_CHORES_ASSIGNMENTS`                      | `true`                             | Chore assignments to users                                              |
| `FEATURE_FLAG_STOCK_PRICE_TRACKING`                    | `true`                             | Prices                                                                  |
| `FEATURE_FLAG_STOCK_LOCATION_TRACKING`                 | `true`                             | Locations                                                               |
| `FEATURE_FLAG_STOCK_BEST_BEFORE_DATE_TRACKING`         | `true`                             | Due dates                                                               |
| `FEATURE_FLAG_STOCK_BEST_BEFORE_DATE_FIELD_NUMBER_PAD` | `true`                             | Number pad on due date fields                                           |
| `FEATURE_FLAG_STOCK_PRODUCT_OPENED_TRACKING`           | `true`                             | Opened products                                                         |
| `FEATURE_FLAG_STOCK_PRODUCT_FREEZING`                  | `true`                             | Freezing and thawing                                                    |
| `FEATURE_FLAG_DISABLE_BROWSER_BARCODE_CAMERA_SCANNING` | `false`                            | Hide camera barcode scanning                                            |
| `FEATURE_FLAG_AUTO_TORCH_ON_WITH_CAMERA`               | `true`                             | Switch the torch on when scanning                                       |

The list comes from `DEFAULT_SETTINGS` in `src/server/config/defaults.ts`. Settings of dropped
features (batteries, tasks, equipment, calendar, LDAP, label and thermal printing) are ignored;
`BASE_PATH` is replaced by the build-time `GROCY_BASE_PATH`.

## 4. Authentication and reverse proxy

Point the proxy at `http://<server>:8080` (or the `grocy` service on a shared Docker network).
`docker-compose.yml` has a commented Traefik example. For a sub-path, build with
`GROCY_BASE_PATH=/grocy` and proxy `/grocy` without stripping the prefix.

**Login form** (default): no settings needed.

**Reverse-proxy authentication**: your proxy (Authelia, Authentik, oauth2-proxy, ...) signs the
user in and passes the username in a header. Grocy trusts that header and creates unknown users
with `DEFAULT_PERMISSIONS`. In `docker/.env`:

```sh
GROCY_AUTH_CLASS=reverse-proxy
GROCY_REVERSE_PROXY_AUTH_HEADER=Remote-User    # the header your proxy sets
```

Anyone who can reach port 8080 directly can send that header and sign in as any user, admin
included. So the app port must not be reachable except through the proxy:

- Proxy on the same host (not in Docker): bind the port to loopback in `docker-compose.yml`,
  `ports: ["127.0.0.1:8080:8080"]`.
- Proxy in Docker: remove the `ports:` entry and put the proxy and `grocy` on one Docker network.
- In addition, list the proxy's addresses, so the header is ignored from anyone else (the
  request is then unauthenticated: 401 on the API):

  ```sh
  GROCY_REVERSE_PROXY_AUTH_TRUSTED_PROXIES=172.16.0.0/12   # Docker networks; or 127.0.0.1,::1
  ```

  Addresses or CIDR ranges, IPv4 or IPv6, comma- or space-separated. Find the proxy's address
  with `docker network inspect <network>`. Not a legacy Grocy setting; empty = any peer.

A request without the header fails with an error (HTTP 500), as in legacy Grocy. Set `GROCY_AUTH_CLASS` as an
environment variable (not in `config.json`): the container healthcheck reads it to expect that.

Check it: `curl -H 'Remote-User: alice' http://localhost:8080/stockoverview` answers 200, and
the user `alice` now exists.

**HTTPS and security headers**: terminate TLS at the proxy and have it send
`X-Forwarded-Proto: https` (nginx: `proxy_set_header X-Forwarded-Proto $scheme;`; Traefik and
Caddy send it by default). Grocy then marks its session cookies `Secure`. Every response carries
`X-Frame-Options: SAMEORIGIN`, `X-Content-Type-Options: nosniff` and
`Referrer-Policy: same-origin`, so Grocy cannot be embedded in a page of another origin; to show it
in a dashboard frame (Home Assistant, Heimdall ...), serve both from the same origin.

**Failed logins** are throttled: after 5 failures for a username (20 from one client address)
each further attempt has to wait 1 s, 2 s, 4 s ... up to 15 minutes; meanwhile even the right
password is answered with "Invalid credentials". A successful login, or a server restart, resets
it. The client address is the TCP peer; with `GROCY_REVERSE_PROXY_AUTH_TRUSTED_PROXIES` set, the
`X-Forwarded-For` of those proxies names it, otherwise all clients behind a proxy share one
address. The setting works with the login form too.

**No authentication**: `GROCY_DISABLE_AUTH=true`. Everyone acts as the first user. Only on a
network you trust.

## 5. Backup and restore

A backup is one file `backup_<date>_<time>.tgz` in `<data>/backups/`, holding a dump of the
Grocy database and the data directory. Each backup deletes backups older than 60 days.

```sh
docker compose exec grocy grocy backup        # or: grocy backup --keep-days 30
docker compose exec grocy grocy list
```

Restore (replaces the whole database and data directory, except `backups/`):

```sh
docker compose stop grocy
docker compose run --rm grocy restore backup_2026-12-13_05-00-00.tgz --yes
docker compose start grocy
```

Backups live next to the data, so copy them off the server. With the default named volume they
are in `/var/lib/docker/volumes/grocy_grocy-data/_data/backups/`. Nightly backups from the
host's crontab:

```cron
30 3 * * * cd /path/to/grocy/web && docker compose exec -T grocy grocy backup
```

## 6. Updating

```sh
docker compose exec grocy grocy backup
git pull
docker compose up -d --build
docker compose ps                             # wait for "healthy"
```

Database migrations run automatically when the new version first uses the database. To roll
back, check out the previous version, `docker compose up -d --build`, and restore the backup
taken before the update.

There is no upgrade path from the legacy PHP Grocy: the new app starts with an empty database.

## Troubleshooting

- `docker compose logs grocy`: settings errors and startup problems.
- "Data directory ... is not writable": `chown -R 1000:1000` the host directory, or set
  `GROCY_UID`/`GROCY_GID` to its owner.
- `mongo` never becomes healthy: `docker compose logs mongo`. If you renamed the service or
  host, the replica set member name `mongo:27017` must still resolve.
- Build fails behind a TLS-inspecting proxy: build from a Node base image that trusts its CA,
  `docker compose build --build-arg NODE_IMAGE=<your image>`.
- Building without Compose: `docker build -t grocy-web:latest --build-context app-root=.. .`
  (from `web/`; the `app-root` context supplies `version.json` and `changelog/`). Without it the
  build stops with "pull access denied" (Docker then looks for an image named `app-root`).
- "additional_contexts" is rejected: update the Compose plugin to 2.17 or newer.
