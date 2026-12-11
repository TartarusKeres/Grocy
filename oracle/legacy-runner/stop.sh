#!/usr/bin/env bash
# Stops a legacy runner started by start.sh/reset.sh. The data directory is kept.
#
# Usage: stop.sh [port | --all]     (default port: $ORACLE_PORT, 8111)
source "$(dirname "${BASH_SOURCE[0]}")/lib/common.sh"

stop_one() {
	local port="$1" sf
	sf="$(state_file "$port")"
	if [[ ! -f "$sf" ]]; then
		# a container may survive a lost state dir
		if docker_usable && docker inspect "grocy-oracle-$port" > /dev/null 2>&1; then
			docker rm -f "grocy-oracle-$port" > /dev/null
			log "stopped container grocy-oracle-$port"
		else
			log "no runner on port $port"
		fi
		return 0
	fi
	# shellcheck disable=SC2034 # filled by sourcing the state file
	local ORACLE_RUNNER="" CONTAINER="" PID="" DATA_DIR="" LOG=""
	# shellcheck disable=SC1090
	source "$sf"
	if [[ "$ORACLE_RUNNER" == docker ]]; then
		docker rm -f "$CONTAINER" > /dev/null 2>&1 || true
	elif [[ -n "$PID" ]] && kill -0 "$PID" 2> /dev/null; then
		kill "$PID" 2> /dev/null || true
		for _ in $(seq 1 50); do kill -0 "$PID" 2> /dev/null || break; sleep 0.1; done
		kill -9 "$PID" 2> /dev/null || true
	fi
	rm -f "$sf"
	log "stopped runner on port $port (data dir kept: $DATA_DIR)"
}

if [[ "${1:-}" == --all ]]; then
	shopt -s nullglob
	for sf in "$ORACLE_STATE_DIR"/runner-*.env; do
		port="${sf##*/runner-}"
		stop_one "${port%.env}"
	done
else
	stop_one "${1:-$ORACLE_PORT}"
fi
