#!/usr/bin/env bash
# Builds the "large" performance dataset (P8-03) into oracle/fixtures-large/large/:
# starts the legacy runner on a copy of the "demo" fixture, runs generate.php against it (port of
# .devtools/data_generation_scripts/9999_big_stock.php and 9999_lots_recipes.php), applies the
# stock_log timestamp shift, and exports grocy.db, dump/ and manifest.json (views/ dropped) with the P0-02 exporter.
#
# Usage: oracle/fixtures-large/build.sh [stock-rounds=500] [recipe-rounds=87]
# Needs what the legacy runner needs (Docker, or PHP 8.5 + libfaketime locally).
source "$(dirname "${BASH_SOURCE[0]}")/../legacy-runner/lib/common.sh"

LARGE_DIR="$ORACLE_DIR/fixtures-large"
OUT="$LARGE_DIR/large"
WORK="$LARGE_DIR/.work"
PORT="${LARGE_PORT:-8141}"
STOCK_ROUNDS="${1:-500}"
RECIPE_ROUNDS="${2:-87}"
MODE="$(resolve_runner)"

while IFS= read -r var; do unset "$var"; done < <(compgen -e | grep '^GROCY_' || true)

# run_php [--faketime] [--host-network] <php arguments...>: the oracle image's PHP (or local PHP 8.5),
# with oracle/ mounted at its host path.
run_php() {
	local faketime=0 host_network=0
	while [[ $# -gt 0 ]]; do
		case "$1" in
			--faketime) faketime=1; shift ;;
			--host-network) host_network=1; shift ;;
			*) break ;;
		esac
	done
	local spec="@${ORACLE_NOW} i${ORACLE_CLOCK_STEP}"
	if [[ "$MODE" == docker ]]; then
		local args=(run --rm --user "$(id -u):$(id -g)" -v "$ORACLE_DIR:$ORACLE_DIR"
			-e "TZ=$ORACLE_TZ" -e "ORACLE_APP_DIR=/grocy" -e ORACLE_NOW -e ORACLE_TZ -e ORACLE_API_KEY)
		((faketime)) && args+=(-e "LD_PRELOAD=/usr/local/lib/libfaketime.so.1" -e "FAKETIME=$spec")
		((host_network)) && args+=(--network host)
		docker "${args[@]}" "$ORACLE_IMAGE" php -d "date.timezone=$ORACLE_TZ" "$@"
	else
		local env_args=(TZ="$ORACLE_TZ" ORACLE_APP_DIR="$REPO_ROOT")
		((faketime)) && env_args+=(LD_PRELOAD="$(find_faketime_lib)" FAKETIME="$spec")
		env "${env_args[@]}" php -d "date.timezone=$ORACLE_TZ" "$@"
	fi
}

stop_runner() { "$ORACLE_RUNNER_DIR/stop.sh" "$PORT" > /dev/null 2>&1 || true; }
trap stop_runner EXIT

rm -rf "$WORK"
mkdir -p "$WORK"
eval "$("$ORACLE_RUNNER_DIR/reset.sh" demo "$PORT")"
log "large: generating ($STOCK_ROUNDS stock rounds, $RECIPE_ROUNDS recipe rounds) on $ORACLE_BASE_URL"
run_php --host-network "$LARGE_DIR/generate.php" "$ORACLE_BASE_URL" "$ORACLE_API_KEY" "$ORACLE_NOW" \
	"$WORK/shift.sql" "$STOCK_ROUNDS" "$RECIPE_ROUNDS" || die "generate.php failed"
stop_runner

cp "$ORACLE_DATA_DIR/grocy.db" "$WORK/grocy.db"
run_php -r '$db = new PDO("sqlite:" . $argv[1]); $db->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
	$db->exec("BEGIN"); $db->exec(file_get_contents($argv[2])); $db->exec("COMMIT"); $db->exec("VACUUM");' \
	"$WORK/grocy.db" "$WORK/shift.sql" || die "timestamp shift failed"

rm -rf "$OUT"
mkdir -p "$OUT"
cp "$WORK/grocy.db" "$OUT/grocy.db"
[[ -d "$ORACLE_DATA_DIR/storage" ]] && cp -R "$ORACLE_DATA_DIR/storage" "$OUT/storage"
run_php --faketime -d memory_limit=2G "$ORACLE_DIR/fixtures/_build/export.php" "$OUT/grocy.db" "$OUT" large \
	|| die "export.php failed"
# views/ are not needed by the perf scripts and would double the size in git.
rm -rf "$WORK" "$OUT/views"
log "large: written to $OUT"
