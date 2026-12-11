#!/usr/bin/env bash
# Verifies the committed fixtures (P0-02):
#   1. determinism: rebuilding reproduces every file byte for byte (build.sh, then compare checksums);
#   2. cross-check: the snapshots equal what the legacy API returns for every listable entity
#      (reset.sh <fixture>, then crosscheck.php).
#
# Usage: oracle/fixtures/_build/check.sh [--no-rebuild] [fixture ...]   (default: empty demo edge)
# Exit code 0 = all checks passed.
source "$(dirname "${BASH_SOURCE[0]}")/lib.sh"

rebuild=1
if [[ "${1:-}" == --no-rebuild ]]; then rebuild=0; shift; fi
if [[ $# -gt 0 ]]; then fixtures=("$@"); else fixtures=(empty demo edge); fi

checksums() {
	local name
	for name in "${fixtures[@]}"; do
		[[ -d "$FIXTURES_DIR/$name" ]] || die "fixture '$name' does not exist; run build.sh first"
		(cd "$FIXTURES_DIR" && find "$name" -type f | LC_ALL=C sort | xargs sha256sum)
	done
}

failed=0
if ((rebuild)); then
	before="$(checksums)"
	mkdir -p "$FIXTURES_WORK_DIR"
	build_log="$FIXTURES_WORK_DIR/check-build.log"
	"$FIXTURES_BUILD_DIR/build.sh" "${fixtures[@]}" > "$build_log" 2>&1 || { tail -n 30 "$build_log" >&2; die "build.sh failed (log: $build_log)"; }
	after="$(checksums)"
	if [[ "$before" == "$after" ]]; then
		log "determinism: rebuild is byte-identical ($(wc -l <<< "$after") files)"
	else
		log "determinism: FAILED, files differ after rebuild:"
		diff <(echo "$before") <(echo "$after") >&2 || true
		failed=1
	fi
fi

stop_runner() { "$ORACLE_RUNNER_DIR/stop.sh" "$FIXTURES_PORT" > /dev/null 2>&1 || true; }
trap stop_runner EXIT
for name in "${fixtures[@]}"; do
	eval "$("$ORACLE_RUNNER_DIR/reset.sh" "$name" "$FIXTURES_PORT" 2> /dev/null)"
	run_php --host-network "$FIXTURES_BUILD_DIR/crosscheck.php" "$ORACLE_BASE_URL" "$ORACLE_API_KEY" "$FIXTURES_DIR/$name" || failed=1
	stop_runner
done

if ((failed)); then die "fixture check failed"; fi
log "fixture check passed: ${fixtures[*]}"
