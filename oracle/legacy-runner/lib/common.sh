# shellcheck shell=bash
# Shared settings and helpers for the legacy runner scripts. Sourced, not executed.

set -euo pipefail

ORACLE_RUNNER_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ORACLE_DIR="$(cd "$ORACLE_RUNNER_DIR/.." && pwd)"
# shellcheck disable=SC2034 # used by build.sh
REPO_ROOT="$(cd "$ORACLE_DIR/.." && pwd)"

# ---- settings (override via environment) ----------------------------------------------------
: "${ORACLE_PORT:=8111}"                              # host port (127.0.0.1)
: "${ORACLE_NOW:=2026-01-15 12:00:00}"                # fake start instant
: "${ORACLE_TZ:=UTC}"                                 # timezone of PHP and SQLite 'localtime'
: "${ORACLE_CLOCK:=step}"                             # step | realtime (see README)
: "${ORACLE_CLOCK_STEP:=0.000001}"                    # step mode: seconds per time call
: "${ORACLE_API_KEY:=oracle-legacy-runner-api-key}"   # known API key, inserted by start.sh
: "${ORACLE_RUNNER:=auto}"                            # auto | docker | local
: "${ORACLE_IMAGE:=grocy-oracle-legacy:latest}"       # docker mode: image tag
: "${ORACLE_STATE_DIR:=$ORACLE_RUNNER_DIR/.state}"     # pid/container files, logs, temp data dirs
: "${ORACLE_LOCAL_APP_DIR:=$ORACLE_RUNNER_DIR/.cache/app}" # local mode: staged legacy app
: "${ORACLE_START_TIMEOUT:=120}"                      # seconds to wait for the server

export ORACLE_PORT ORACLE_NOW ORACLE_TZ ORACLE_CLOCK ORACLE_CLOCK_STEP ORACLE_API_KEY

log() { echo "[oracle] $*" >&2; }
die() { echo "[oracle] error: $*" >&2; exit 1; }

oracle_base_url() { echo "http://127.0.0.1:${1:-$ORACLE_PORT}"; }

# Validates ORACLE_NOW ("YYYY-MM-DD HH:MM:SS").
check_now() {
	[[ "$ORACLE_NOW" =~ ^[0-9]{4}-[0-9]{2}-[0-9]{2}\ [0-9]{2}:[0-9]{2}:[0-9]{2}$ ]] \
		|| die "ORACLE_NOW must look like 'YYYY-MM-DD HH:MM:SS', got '$ORACLE_NOW'"
}

docker_usable() { command -v docker > /dev/null 2>&1 && docker info > /dev/null 2>&1; }

local_php_usable() {
	command -v php > /dev/null 2>&1 && php -r 'exit(PHP_VERSION_ID >= 80500 ? 0 : 1);' 2> /dev/null
}

# Prints the effective runner mode (docker | local) or dies.
resolve_runner() {
	case "$ORACLE_RUNNER" in
		docker)
			docker_usable || die "ORACLE_RUNNER=docker but the Docker daemon is not reachable"
			echo docker ;;
		local)
			local_php_usable || die "ORACLE_RUNNER=local needs PHP >= 8.5 on PATH (found: $(php -r 'echo PHP_VERSION;' 2> /dev/null || echo none))"
			echo local ;;
		auto)
			if docker_usable; then echo docker
			elif local_php_usable; then echo local
			else die "neither a working Docker daemon nor PHP >= 8.5 found (see oracle/legacy-runner/README.md)"
			fi ;;
		*) die "ORACLE_RUNNER must be auto, docker or local, got '$ORACLE_RUNNER'" ;;
	esac
}

# Finds libfaketime for local mode.
find_faketime_lib() {
	if [[ -n "${ORACLE_FAKETIME_LIB:-}" ]]; then echo "$ORACLE_FAKETIME_LIB"; return; fi
	local candidate
	for candidate in \
		/usr/lib/x86_64-linux-gnu/faketime/libfaketime.so.1 \
		/usr/lib/aarch64-linux-gnu/faketime/libfaketime.so.1 \
		/usr/lib/faketime/libfaketime.so.1 \
		/usr/lib64/faketime/libfaketime.so.1 \
		/usr/local/lib/faketime/libfaketime.so.1 \
		/opt/homebrew/lib/faketime/libfaketime.1.dylib \
		/usr/local/lib/faketime/libfaketime.1.dylib; do
		if [[ -f "$candidate" ]]; then echo "$candidate"; return; fi
	done
	die "libfaketime not found; install it (apt install libfaketime / brew install libfaketime) or set ORACLE_FAKETIME_LIB"
}

state_file() { echo "$ORACLE_STATE_DIR/runner-${1:-$ORACLE_PORT}.env"; }

abs_path() { (cd "$1" && pwd); }

# Writes a minimal config.php into a data dir if it has none. All settings then come from
# config-dist.php defaults, overridable with GROCY_* environment variables.
ensure_data_dir() {
	local dir="$1"
	mkdir -p "$dir"
	if [[ ! -f "$dir/config.php" ]]; then
		cat > "$dir/config.php" << 'PHP'
<?php

// Written by oracle/legacy-runner. Intentionally empty: every setting uses its default from
// config-dist.php unless overridden by a GROCY_<SETTING> environment variable passed to start.sh.
PHP
	fi
}
