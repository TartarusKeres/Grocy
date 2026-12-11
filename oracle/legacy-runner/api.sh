#!/usr/bin/env bash
# Calls the API of a running legacy runner with the known API key.
#
# Usage: api.sh <method> <path> [json | @file]
#   <path>   with or without the /api prefix, may include a query string: /system/info, /api/objects/products?limit=2
# Prints the response body to stdout and "HTTP <status>" to stderr.
# Exit code: 0 for 1xx-3xx, 1 for 4xx/5xx, 2 for usage or connection errors.
# Port and key: ORACLE_PORT (default 8111), ORACLE_API_KEY.
source "$(dirname "${BASH_SOURCE[0]}")/lib/common.sh"

if [[ $# -lt 2 || $# -gt 3 ]]; then
	echo "usage: api.sh <method> <path> [json | @file]" >&2
	exit 2
fi
method="${1^^}"
path="$2"
[[ "$path" == /* ]] || path="/$path"
[[ "$path" == /api/* || "$path" == /api ]] || path="/api$path"

curl_args=(-sS -g -X "$method" -H "GROCY-API-KEY: $ORACLE_API_KEY" -H "Accept: application/json"
	-w '\n%{http_code}')
if [[ $# -eq 3 ]]; then
	curl_args+=(-H "Content-Type: application/json" --data-binary "$3")
fi

out="$(curl "${curl_args[@]}" "$(oracle_base_url)$path")" || { echo "api.sh: request failed" >&2; exit 2; }
status="${out##*$'\n'}"
body="${out%$'\n'*}"
printf '%s' "$body"
[[ -n "$body" ]] && echo
echo "HTTP $status" >&2
[[ "$status" -lt 400 ]]
