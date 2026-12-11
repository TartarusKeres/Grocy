#!/usr/bin/env bash
# Self-test of the legacy runner (P0-01 acceptance):
#   fresh install -> migrations -> API key -> GET /api/system/info 200
#   GET /api/system/time returns the fake instant (PHP and SQLite)
#   static assets (public/packages) are served
#   a second reset gives identical results (reproducible clock)
#
# Usage: selftest.sh [port]     (default 8199). Exits non-zero on failure.
source "$(dirname "${BASH_SOURCE[0]}")/lib/common.sh"

port="${1:-8199}"
export ORACLE_PORT="$port"
expected_now="$ORACLE_NOW"
failures=0

check() {
	local what="$1" actual="$2" expected="$3"
	if [[ "$actual" == "$expected" ]]; then
		log "ok   $what"
	else
		log "FAIL $what: expected '$expected', got '$actual'"
		failures=$((failures + 1))
	fi
}

# shellcheck disable=SC2016 # PHP/Python code, not shell expansions
json_get() { php -r '$d = json_decode(stream_get_contents(STDIN), true); $v = $d; foreach (explode(".", $argv[1]) as $k) { $v = $v[$k] ?? null; } echo is_scalar($v) ? $v : json_encode($v);' "$1" 2> /dev/null \
	|| python3 -c 'import json,sys; v=json.load(sys.stdin)
for k in sys.argv[1].split("."): v=v.get(k) if isinstance(v,dict) else None
print(v if not isinstance(v,(dict,list)) else json.dumps(v), end="")' "$1"; }

run_once() {
	"$ORACLE_RUNNER_DIR/reset.sh" _fresh "$port" > /dev/null
	local base
	base="$(oracle_base_url "$port")"

	check "GET /api/system/info status" "$(curl -s -o /dev/null -w '%{http_code}' -H "GROCY-API-KEY: $ORACLE_API_KEY" "$base/api/system/info")" 200
	check "GET /api/system/info without key status" "$(curl -s -o /dev/null -w '%{http_code}' "$base/api/system/info")" 401
	local time_json
	time_json="$("$ORACLE_RUNNER_DIR/api.sh" GET /system/time 2> /dev/null)"
	check "system/time time_local" "$(json_get time_local <<< "$time_json")" "$expected_now"
	check "system/time time_local_sqlite3" "$(json_get time_local_sqlite3 <<< "$time_json")" "$expected_now"
	check "system/time timezone" "$(json_get timezone <<< "$time_json")" "$ORACLE_TZ"
	check "static asset public/packages/jquery" "$(curl -s -o /dev/null -w '%{http_code}' "$base/packages/jquery/dist/jquery.min.js")" 200
	check "login page" "$(curl -s -o /dev/null -w '%{http_code}' "$base/login")" 200

	# a booking creates rows with now-based timestamps and uniqid()s: proves the clock advances
	"$ORACLE_RUNNER_DIR/api.sh" POST /objects/locations '{"name":"Oracle selftest"}' > /dev/null 2>&1
	"$ORACLE_RUNNER_DIR/api.sh" GET '/objects/locations?query[]=name=Oracle%20selftest' 2> /dev/null
}

trap '"$ORACLE_RUNNER_DIR/stop.sh" "$port" > /dev/null 2>&1 || true' EXIT

first="$(run_once)"
second="$(run_once)"
check "reproducible results across two resets" "$second" "$first"
check "selftest row created at the fake instant" "$(json_get 0.row_created_timestamp <<< "$first")" "$expected_now"

if ((failures > 0)); then
	log "selftest: $failures check(s) failed"
	exit 1
fi
log "selftest: all checks passed"
