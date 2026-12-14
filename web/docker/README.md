<!-- Owner WP: P7-03 -->

# Running Grocy with Docker

The image runs the Next.js standalone server as the non-root user `node` (uid 1000) on port 8080.
MongoDB runs as a single-node replica set (transactions need one); its healthcheck initiates the
replica set on first start. All commands run from `web/`.

## Install

```sh
cp docker/env.example docker/.env        # optional: Grocy settings (GROCY_CURRENCY, ...)
docker compose up -d --build
```

Open `http://<host>:8080`. The database and its collections are created on the first request.

The build context is `web/` plus a second, named context `app-root` (the repo root), from which the
image takes only `version.json` and `changelog/` for the About page and `/api/system/info`.
Compose passes it (`additional_contexts`, Docker Compose 2.17 or newer). Building the image
without Compose:

```sh
docker build -t grocy-web:latest --build-context app-root=.. .
docker build -t grocy-web:latest --build-context app-root=.. --build-arg GROCY_BASE_PATH=/grocy .
```

| Compose variable          | Default                 | Meaning                                                                                                                                        |
| ------------------------- | ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `GROCY_PORT`              | `8080`                  | Host port                                                                                                                                      |
| `GROCY_BASE_PATH`         | empty                   | Sub-path (e.g. `/grocy`). **Build time**: rebuild after a change                                                                               |
| `GROCY_DATA`              | volume `grocy-data`     | Data directory (`config.json`, `settingoverrides/`, `storage/`, `backups/`). A host path such as `./data` works if `GROCY_UID` can write to it |
| `GROCY_UID` / `GROCY_GID` | `1000`                  | User the app runs as                                                                                                                           |
| `GROCY_MONGODB_URI`       | bundled `mongo` service | Another MongoDB replica set                                                                                                                    |
| `GROCY_IMAGE`             | `grocy-web:latest`      | Image name/tag                                                                                                                                 |
| `TZ`                      | `UTC`                   | Time zone of the app (dates such as best-before are local)                                                                                     |

Set them in the shell or in `web/.env`. Grocy settings (`GROCY_<NAME>`, ADR-009) go in
`docker/.env`; `data/config.json` and `data/settingoverrides/<NAME>.txt` work as before.

Behind a reverse proxy, forward to port 8080; `docker-compose.yml` has a commented Traefik
example. For a sub-path, build with `GROCY_BASE_PATH=/grocy docker compose up -d --build` and
proxy `/grocy` without stripping the prefix.

## Backups

A backup is one `.tgz` in `data/backups/` holding `mongo.archive.gz` (mongodump of the Grocy
database) and `data/` (the data directory without `backups/`). Like the legacy `update.sh`, each
backup deletes backups older than 60 days.

```sh
docker compose exec grocy grocy backup                 # or: grocy backup --keep-days 30
docker compose exec grocy grocy list
docker compose stop grocy                              # restore with the app stopped
docker compose run --rm grocy restore backup_2026-12-13_05-00-00.tgz --yes
docker compose start grocy
```

`restore` drops and replaces the Grocy collections and everything in the data directory except
`backups/`. Copy `data/backups/` off the host (the `grocy-data` volume is under
`/var/lib/docker/volumes/grocy_grocy-data/_data`). For scheduled backups, run the `backup` line
from the host's cron.

## Upgrade

```sh
docker compose exec grocy grocy backup
git pull                                  # or pull a newer GROCY_IMAGE
docker compose up -d --build
```

Schema migrations run inside the app against MongoDB when it first touches the database after
the start (`src/server/db/migrations`); there is no separate migration step. To roll back,
start the previous image and `restore` the backup taken before the upgrade.

There is no upgrade path from the legacy PHP Grocy (ADR-011).
