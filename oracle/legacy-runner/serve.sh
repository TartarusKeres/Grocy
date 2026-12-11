#!/usr/bin/env bash
# Starts legacy Grocy with PHP's built-in web server under libfaketime.
# Runs in the foreground. Used inside the Docker image (entrypoint) and by the local (non-Docker) mode.
# Normally not called directly: use start.sh.
#
# Environment (all set by start.sh):
#   ORACLE_APP_DIR       legacy app root (contains public/index.php and packages/)
#   GROCY_DATAPATH       data directory (config.php, grocy.db, storage/, viewcache/)
#   ORACLE_LISTEN        host:port for php -S (default 0.0.0.0:8080)
#   ORACLE_NOW           fake start instant, "YYYY-MM-DD HH:MM:SS" (default 2026-01-15 12:00:00)
#   ORACLE_TZ            timezone of the PHP process and SQLite 'localtime' (default UTC)
#   ORACLE_CLOCK         step (default) | realtime
#   ORACLE_CLOCK_STEP    seconds added per time call in step mode (default 0.000001)
#   ORACLE_FAKETIME_LIB  path to libfaketime.so.1 (default /usr/local/lib/libfaketime.so.1)
set -euo pipefail

here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
: "${ORACLE_APP_DIR:?ORACLE_APP_DIR is not set}"
: "${GROCY_DATAPATH:?GROCY_DATAPATH is not set}"
listen="${ORACLE_LISTEN:-0.0.0.0:8080}"
now="${ORACLE_NOW:-2026-01-15 12:00:00}"
clock="${ORACLE_CLOCK:-step}"
step="${ORACLE_CLOCK_STEP:-0.000001}"
lib="${ORACLE_FAKETIME_LIB:-/usr/local/lib/libfaketime.so.1}"

case "$clock" in
	step) faketime_spec="@${now} i${step}" ;;
	realtime) faketime_spec="@${now}" ;;
	*) echo "serve.sh: ORACLE_CLOCK must be 'step' or 'realtime', got '$clock'" >&2; exit 2 ;;
esac

if [[ ! -f "$lib" ]]; then
	echo "serve.sh: libfaketime not found at '$lib' (set ORACLE_FAKETIME_LIB)" >&2
	exit 2
fi

case "$(uname -s)" in
	Darwin)
		export DYLD_INSERT_LIBRARIES="$lib"
		export DYLD_FORCE_FLAT_NAMESPACE=1
		;;
	*)
		export LD_PRELOAD="$lib${LD_PRELOAD:+:$LD_PRELOAD}"
		;;
esac

export FAKETIME="$faketime_spec"
export TZ="${ORACLE_TZ:-UTC}"
export GROCY_DATAPATH
export ORACLE_APP_DIR
# One worker process only: requests are handled strictly one after another, which keeps the
# per-process fake clock (and thus all generated timestamps/uniqid values) reproducible.
unset PHP_CLI_SERVER_WORKERS

echo "serve.sh: php -S ${listen}, FAKETIME='${FAKETIME}', TZ=${TZ}, GROCY_DATAPATH=${GROCY_DATAPATH}" >&2
# date.timezone: PHP ignores TZ, SQLite's 'localtime' uses it; keep both in step.
# output_buffering=4096: as in php.ini-production/-development (the CLI default is 0); app.php relies on
#   a buffer (ob_clean() before $app->run()).
# display_errors=stderr: PHP notices/warnings go to the server log instead of into responses, as with
#   display_errors=Off in php.ini-production, so they cannot corrupt recorded API responses.
exec php \
	-d "date.timezone=${TZ}" \
	-d output_buffering=4096 \
	-d display_errors=stderr \
	-d log_errors=Off \
	-S "$listen" \
	-t "$ORACLE_APP_DIR/public" \
	"$here/router.php"
