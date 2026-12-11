#!/usr/bin/env bash
# Starts legacy Grocy against a data directory, with a fake clock, and bootstraps it:
# runs the database migrations (GET / twice), inserts the known API key and checks
# GET /api/system/info. Returns when the app is ready.
#
# Usage: start.sh <data-dir> [port]
#
# stdout: KEY=VALUE lines (ORACLE_BASE_URL, ORACLE_API_KEY, ORACLE_PORT, ORACLE_DATA_DIR,
#         ORACLE_NOW, ORACLE_RUNNER), usable with eval "$(start.sh ...)". Progress goes to stderr.
# GROCY_* environment variables (e.g. GROCY_MODE=dev) are passed to the app as setting overrides.
source "$(dirname "${BASH_SOURCE[0]}")/lib/common.sh"

[[ $# -ge 1 && $# -le 2 ]] || die "usage: start.sh <data-dir> [port]"
data_dir_arg="$1"
[[ $# -eq 2 ]] && ORACLE_PORT="$2"
[[ "$ORACLE_PORT" =~ ^[0-9]+$ ]] || die "port must be a number, got '$ORACLE_PORT'"
check_now

mode="$(resolve_runner)"
mkdir -p "$ORACLE_STATE_DIR"
ensure_data_dir "$data_dir_arg"
data_dir="$(abs_path "$data_dir_arg")"
base_url="$(oracle_base_url "$ORACLE_PORT")"
sf="$(state_file "$ORACLE_PORT")"

[[ -f "$sf" ]] && die "a runner is already registered on port $ORACLE_PORT ($sf); run stop.sh $ORACLE_PORT first"
if curl -s -o /dev/null --max-time 2 "$base_url/"; then
	die "port $ORACLE_PORT is already in use"
fi

grocy_env=()
while IFS= read -r name; do
	[[ "$name" == GROCY_DATAPATH ]] && continue
	grocy_env+=("$name")
done < <(compgen -e | grep '^GROCY_' || true)

log "starting legacy Grocy ($mode) on $base_url, data dir $data_dir, clock $ORACLE_CLOCK from '$ORACLE_NOW' $ORACLE_TZ"

if [[ "$mode" == docker ]]; then
	if ! docker image inspect "$ORACLE_IMAGE" > /dev/null 2>&1; then
		"$ORACLE_RUNNER_DIR/build.sh"
	fi
	container="grocy-oracle-$ORACLE_PORT"
	docker rm -f "$container" > /dev/null 2>&1 || true
	run_args=(run -d --name "$container"
		--user "$(id -u):$(id -g)"
		-p "127.0.0.1:$ORACLE_PORT:8080"
		-v "$data_dir:/data"
		-v "$ORACLE_RUNNER_DIR:/oracle:ro"
		-e "ORACLE_NOW=$ORACLE_NOW" -e "ORACLE_TZ=$ORACLE_TZ"
		-e "ORACLE_CLOCK=$ORACLE_CLOCK" -e "ORACLE_CLOCK_STEP=$ORACLE_CLOCK_STEP")
	for name in "${grocy_env[@]}"; do run_args+=(-e "$name"); done
	docker "${run_args[@]}" "$ORACLE_IMAGE" > /dev/null
	printf 'ORACLE_RUNNER=docker\nCONTAINER=%s\nDATA_DIR=%q\n' "$container" "$data_dir" > "$sf"
	is_alive() { [[ "$(docker inspect -f '{{.State.Running}}' "$container" 2> /dev/null)" == true ]]; }
	show_log() { docker logs --tail 40 "$container" >&2 || true; }
	run_bootstrap() { docker exec "$container" php /oracle/bootstrap.php /data/grocy.db "$ORACLE_API_KEY" "$ORACLE_NOW"; }
else
	if [[ ! -f "$ORACLE_LOCAL_APP_DIR/packages/autoload.php" || ! -d "$ORACLE_LOCAL_APP_DIR/public/packages" ]]; then
		"$ORACLE_RUNNER_DIR/build.sh"
	fi
	logfile="$ORACLE_STATE_DIR/runner-$ORACLE_PORT.log"
	ORACLE_FAKETIME_LIB="$(find_faketime_lib)" \
		ORACLE_APP_DIR="$ORACLE_LOCAL_APP_DIR" \
		GROCY_DATAPATH="$data_dir" \
		ORACLE_LISTEN="127.0.0.1:$ORACLE_PORT" \
		nohup "$ORACLE_RUNNER_DIR/serve.sh" > "$logfile" 2>&1 &
	pid=$!
	printf 'ORACLE_RUNNER=local\nPID=%s\nDATA_DIR=%q\nLOG=%q\n' "$pid" "$data_dir" "$logfile" > "$sf"
	is_alive() { kill -0 "$pid" 2> /dev/null; }
	show_log() { tail -n 40 "$logfile" >&2 || true; }
	run_bootstrap() { php "$ORACLE_RUNNER_DIR/bootstrap.php" "$data_dir/grocy.db" "$ORACLE_API_KEY" "$ORACLE_NOW"; }
fi

fail() {
	log "start failed: $*"
	show_log
	"$ORACLE_RUNNER_DIR/stop.sh" "$ORACLE_PORT" > /dev/null 2>&1 || true
	exit 1
}

# 1. wait until the server answers
deadline=$((SECONDS + ORACLE_START_TIMEOUT))
until curl -s -o /dev/null --max-time 2 "$base_url/"; do
	is_alive || fail "server process exited"
	((SECONDS < deadline)) || fail "server did not answer within ${ORACLE_START_TIMEOUT}s"
	sleep 0.5
done

# 2. migrations: the first request after a version/data-dir change only resets the view cache and
#    redirects to /, the root route then runs the schema migrations (app.php, SystemController::Root).
for attempt in 1 2; do
	code="$(curl -s -o /dev/null -w '%{http_code}' --max-time "$ORACLE_START_TIMEOUT" "$base_url/")"
	[[ "$code" == 302 || "$code" == 200 ]] || fail "GET / (attempt $attempt) returned HTTP $code"
done

# 3. known API key
run_bootstrap >&2 || fail "could not insert the API key"

# 4. readiness check
code="$(curl -s -o /dev/null -w '%{http_code}' -H "GROCY-API-KEY: $ORACLE_API_KEY" "$base_url/api/system/info")"
[[ "$code" == 200 ]] || fail "GET /api/system/info returned HTTP $code"

log "ready: $base_url (API key header GROCY-API-KEY: $ORACLE_API_KEY)"
printf 'ORACLE_BASE_URL=%s\nORACLE_API_KEY=%q\nORACLE_PORT=%s\nORACLE_DATA_DIR=%q\nORACLE_NOW=%q\nORACLE_RUNNER=%s\n' \
	"$base_url" "$ORACLE_API_KEY" "$ORACLE_PORT" "$data_dir" "$ORACLE_NOW" "$mode"
