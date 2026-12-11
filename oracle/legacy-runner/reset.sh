#!/usr/bin/env bash
# Gives a runner a fresh copy of a fixture: stops the runner on the port, recreates its data dir
# ($ORACLE_STATE_DIR/data/port-<port>) from the fixture and starts it again (start.sh).
#
# Usage: reset.sh <fixture> [port] [--no-start]
#   <fixture>    a name under oracle/fixtures/ (copies grocy.db and storage/ if present),
#                a path to such a directory or to a grocy.db file,
#                or "_fresh" for an empty data dir (fresh install, migrations create the schema)
#   --no-start   only prepare the data dir, print ORACLE_DATA_DIR=<path>
# stdout: as start.sh
source "$(dirname "${BASH_SOURCE[0]}")/lib/common.sh"

no_start=0
args=()
for arg in "$@"; do
	if [[ "$arg" == --no-start ]]; then no_start=1; else args+=("$arg"); fi
done
[[ ${#args[@]} -ge 1 && ${#args[@]} -le 2 ]] || die "usage: reset.sh <fixture> [port] [--no-start]"
fixture="${args[0]}"
[[ ${#args[@]} -eq 2 ]] && ORACLE_PORT="${args[1]}"
[[ "$ORACLE_PORT" =~ ^[0-9]+$ ]] || die "port must be a number, got '$ORACLE_PORT'"

# resolve the fixture source
src_db=""
src_storage=""
if [[ "$fixture" != _fresh ]]; then
	if [[ -d "$ORACLE_DIR/fixtures/$fixture" && "$fixture" != */* ]]; then
		src="$ORACLE_DIR/fixtures/$fixture"
	elif [[ -e "$fixture" ]]; then
		src="$fixture"
	else
		die "fixture '$fixture' not found (looked in $ORACLE_DIR/fixtures/ and as a path)"
	fi
	if [[ -f "$src" ]]; then
		src_db="$src"
	else
		[[ -f "$src/grocy.db" ]] || die "fixture '$fixture' has no grocy.db"
		src_db="$src/grocy.db"
		[[ -d "$src/storage" ]] && src_storage="$src/storage"
	fi
fi

"$ORACLE_RUNNER_DIR/stop.sh" "$ORACLE_PORT" 2> /dev/null || true

data_dir="$ORACLE_STATE_DIR/data/port-$ORACLE_PORT"
case "$data_dir" in "$ORACLE_STATE_DIR"/data/port-*) ;; *) die "refusing to wipe '$data_dir'" ;; esac
rm -rf "$data_dir"
mkdir -p "$data_dir"
if [[ -n "$src_db" ]]; then cp "$src_db" "$data_dir/grocy.db"; fi
if [[ -n "$src_storage" ]]; then cp -R "$src_storage" "$data_dir/storage"; fi
ensure_data_dir "$data_dir"
log "data dir $data_dir prepared from fixture '$fixture'"

if [[ $no_start == 1 ]]; then
	printf 'ORACLE_DATA_DIR=%q\n' "$data_dir"
	exit 0
fi
exec "$ORACLE_RUNNER_DIR/start.sh" "$data_dir" "$ORACLE_PORT"
