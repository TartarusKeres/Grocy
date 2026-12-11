# shellcheck shell=bash
# Shared settings and helpers for the fixture build scripts (P0-02). Sourced, not executed.
# Reuses the legacy runner's settings and helpers (oracle/legacy-runner/lib/common.sh, read-only).

FIXTURES_BUILD_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
FIXTURES_DIR="$(cd "$FIXTURES_BUILD_DIR/.." && pwd)"
# shellcheck source=../../legacy-runner/lib/common.sh
source "$FIXTURES_BUILD_DIR/../../legacy-runner/lib/common.sh"

# ---- settings (override via environment) ----------------------------------------------------
: "${FIXTURES_PORT:=8131}"                             # port of the runner used while building
: "${FIXTURES_WORK_DIR:=$FIXTURES_BUILD_DIR/.work}"     # data dirs during the build (git-ignored)
: "${FIXTURES_RNG_SEED:=20260115}"                      # mt_srand() seed, see config.php.tpl

# The fixtures are defined for the runner defaults. Other values would silently change every
# date in the snapshots, so they are rejected instead of being passed through.
[[ "$ORACLE_NOW" == "2026-01-15 12:00:00" && "$ORACLE_TZ" == UTC && "$ORACLE_CLOCK" == step ]] \
	|| die "fixtures are built with ORACLE_NOW='2026-01-15 12:00:00', ORACLE_TZ=UTC, ORACLE_CLOCK=step (unset the overrides)"

FIXTURES_MODE="$(resolve_runner)"


# run_php [--faketime] [--host-network] <php arguments...>
# Runs the PHP CLI of the oracle image (Docker mode) or the local PHP >= 8.5 (local mode).
# The fixture directories are mounted at their host paths, so the same paths work in both modes.
# --faketime runs PHP (and SQLite inside it) under libfaketime with the runner's clock spec.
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
	if [[ "$FIXTURES_MODE" == docker ]]; then
		local args=(run --rm --user "$(id -u):$(id -g)"
			-v "$FIXTURES_DIR:$FIXTURES_DIR"
			-e "TZ=$ORACLE_TZ" -e "ORACLE_APP_DIR=/grocy"
			-e ORACLE_NOW -e ORACLE_TZ -e ORACLE_API_KEY)
		if [[ "$FIXTURES_WORK_DIR" != "$FIXTURES_DIR"/* ]]; then
			args+=(-v "$FIXTURES_WORK_DIR:$FIXTURES_WORK_DIR")
		fi
		if ((faketime)); then
			args+=(-e "LD_PRELOAD=/usr/local/lib/libfaketime.so.1" -e "FAKETIME=$spec")
		fi
		if ((host_network)); then args+=(--network host); fi
		docker "${args[@]}" "$ORACLE_IMAGE" php -d "date.timezone=$ORACLE_TZ" "$@"
	else
		if ((faketime)); then
			local lib
			lib="$(find_faketime_lib)"
			if [[ "$(uname -s)" == Darwin ]]; then
				DYLD_INSERT_LIBRARIES="$lib" DYLD_FORCE_FLAT_NAMESPACE=1 FAKETIME="$spec" TZ="$ORACLE_TZ" \
					ORACLE_APP_DIR="$REPO_ROOT" php -d "date.timezone=$ORACLE_TZ" "$@"
			else
				LD_PRELOAD="$lib" FAKETIME="$spec" TZ="$ORACLE_TZ" \
					ORACLE_APP_DIR="$REPO_ROOT" php -d "date.timezone=$ORACLE_TZ" "$@"
			fi
		else
			TZ="$ORACLE_TZ" ORACLE_APP_DIR="$REPO_ROOT" php -d "date.timezone=$ORACLE_TZ" "$@"
		fi
	fi
}
