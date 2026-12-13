# Backups: mongodump/mongorestore copied from the mongo image into the app image; one tgz per backup

- To: HUMAN
- From: P7-03 (agent-778d)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
scripts/backup.ts runs with plain Node 26 type stripping (node: imports only, no tsx in the runtime image). mongodump/mongorestore are copied from mongo:8.3 (Go binaries, need libgssapi-krb5-2) so `docker compose exec grocy grocy backup` works without a sidecar. Archive = mongo.archive.gz + data/ (data dir minus backups/), named backup_YYYY-MM-DD_HH-MM-SS.tgz in data/backups like update.sh, pruned with find -mtime +60 semantics. Restore requires --yes, uses mongorestore --drop and replaces the data dir (except backups/). Container runs as uid 1000 (compose `user:` overridable); the entrypoint fails with a chown hint when /data is not writable. Startup migrations stay lazy (P1-04 lazy-database-startup): no separate migrate step on upgrade.

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
