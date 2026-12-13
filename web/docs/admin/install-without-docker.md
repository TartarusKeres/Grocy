<!-- Owner WP: P7-04b -->

# Installing without Docker

Docker Compose ([Deploying Grocy](../deploy.md)) is the supported way. This page runs the same
build directly with Node, for example in an LXC container or next to an existing MongoDB.

## Requirements

- Node.js 26 and pnpm 12 (`corepack enable` gives the pinned pnpm).
- MongoDB 8 as a **replica set** (a single node is enough). Grocy needs transactions.
- For backups: `mongodump` and `mongorestore` (MongoDB Database Tools) on the `PATH`.
- A Git checkout of this repository. The build reads `../grocy.openapi.json` and the server reads
  `version.json` and `changelog/` from the repository root.

A standalone MongoDB becomes a one-node replica set with `replication.replSetName: rs0` in
`mongod.conf`, a restart, then once: `mongosh --eval 'rs.initiate()'`.

## Build

```sh
cd grocy/web
pnpm install --frozen-lockfile
GROCY_BASE_PATH= pnpm build          # set a sub-path such as /grocy here, it is fixed at build time
cp -r .next/static .next/standalone/.next/
cp -r public .next/standalone/
```

The result is `.next/standalone/`, a self-contained server (`server.js` plus the modules it needs).

## Run

```sh
cd grocy/web
PORT=8080 HOSTNAME=0.0.0.0 \
GROCY_APP_ROOT="$(cd .. && pwd)" \
GROCY_DATAPATH=/var/lib/grocy \
GROCY_MONGODB_URI='mongodb://127.0.0.1:27017/grocy?replicaSet=rs0' \
TZ=Europe/Berlin \
node .next/standalone/server.js
```

- `GROCY_APP_ROOT` is the repository root. It is needed because the standalone server changes its
  working directory; without it the About page and `/api/system/info` fail with
  `ENOENT ... version.json`.
- `GROCY_DATAPATH` must exist and be writable by the user running Node (`storage/` and `backups/`
  are created in it). All other settings: [Configuration reference](configuration.md).
- Run it as an unprivileged user, behind a reverse proxy for HTTPS.

A systemd unit:

```ini
# /etc/systemd/system/grocy.service
[Unit]
Description=Grocy
After=network.target mongod.service

[Service]
User=grocy
WorkingDirectory=/opt/grocy/web
Environment=NODE_ENV=production PORT=8080 HOSTNAME=127.0.0.1 TZ=Europe/Berlin
Environment=GROCY_APP_ROOT=/opt/grocy GROCY_DATAPATH=/var/lib/grocy
Environment=GROCY_MONGODB_URI=mongodb://127.0.0.1:27017/grocy?replicaSet=rs0
ExecStart=/usr/bin/node .next/standalone/server.js
Restart=on-failure

[Install]
WantedBy=multi-user.target
```

## Backups

The backup script of the Docker image runs the same way:

```sh
cd /opt/grocy/web
GROCY_DATAPATH=/var/lib/grocy GROCY_MONGODB_URI='mongodb://...' node scripts/backup.ts backup
node scripts/backup.ts list           # with the same environment
node scripts/backup.ts restore backup_<date>_<time>.tgz --yes   # stop Grocy first
```

What a backup contains and how restore behaves: [Backup and restore](../deploy.md#5-backup-and-restore).

## Updating

Take a backup, `git pull`, repeat the build steps, restart the service. Roll back by checking out
the previous version, building, and restoring the backup taken before the update.
