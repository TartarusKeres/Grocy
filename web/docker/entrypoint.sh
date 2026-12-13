#!/bin/sh
# Owner WP: P7-03
# Container entrypoint, also on PATH as `grocy` (for `docker compose exec grocy grocy backup`).
# Commands:
#   serve                  start Grocy (default)
#   backup [--keep-days N] write a backup to /data/backups and prune old ones (scripts/backup.ts)
#   restore <file> --yes   restore a backup (stop the app container first)
#   list                   list the backups
#   <anything else>        run it as a command (e.g. sh)
set -eu

data="${GROCY_DATAPATH:-/data}"

check_data_dir() {
  for dir in "$data" "$data/storage" "$data/backups"; do
    mkdir -p "$dir" 2>/dev/null || true
    if [ ! -w "$dir" ]; then
      echo "grocy: $dir is not writable by uid $(id -u). Fix the owner of the mounted directory," >&2
      echo "grocy: e.g. 'sudo chown -R $(id -u):$(id -g) <host dir>', or set GROCY_UID/GROCY_GID." >&2
      exit 1
    fi
  done
}

# `grocy <command>` and `<command>` are the same.
[ "${1:-}" = "grocy" ] && shift
cmd="${1:-serve}"
[ "$#" -gt 0 ] && shift

case "$cmd" in
  serve)
    check_data_dir
    exec node /app/server.js
    ;;
  backup | restore | list | prune)
    check_data_dir
    exec node /app/scripts/backup.ts "$cmd" "$@"
    ;;
  help | -h | --help)
    echo "Commands: serve (default) | backup [--keep-days N] | list | prune | restore <file> --yes"
    echo "Anything else runs as a command. Details: docker/README.md"
    ;;
  *)
    exec "$cmd" "$@"
    ;;
esac
