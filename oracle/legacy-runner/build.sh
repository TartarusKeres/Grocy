#!/usr/bin/env bash
# Prepares the legacy app for the selected runner mode.
#   docker: builds the image $ORACLE_IMAGE (build context = repository root)
#   local:  stages a copy of the legacy app in .cache/app and installs composer + yarn packages there
#
# Usage: build.sh [--force]
#   --force   docker: build without cache; local: re-install dependencies
#
# Docker build behind a proxy: HTTPS_PROXY/HTTP_PROXY/NO_PROXY are forwarded as build args.
# If the proxy listens on localhost the build uses --network host. If only an HTTPS proxy is set,
# apt is switched to https://deb.debian.org. An extra CA bundle for a TLS-inspecting proxy is taken
# from ORACLE_EXTRA_CA_CERT, or from SSL_CERT_FILE if that is set; it is trusted during the build only.
source "$(dirname "${BASH_SOURCE[0]}")/lib/common.sh"

force=0
[[ "${1:-}" == "--force" ]] && force=1

mode="$(resolve_runner)"

if [[ "$mode" == docker ]]; then
	args=(build -f "$ORACLE_RUNNER_DIR/Dockerfile" -t "$ORACLE_IMAGE")
	[[ $force == 1 ]] && args+=(--no-cache)

	https_proxy_value="${HTTPS_PROXY:-${https_proxy:-}}"
	http_proxy_value="${HTTP_PROXY:-${http_proxy:-}}"
	no_proxy_value="${NO_PROXY:-${no_proxy:-}}"
	if [[ -n "$https_proxy_value" ]]; then args+=(--build-arg "HTTPS_PROXY=$https_proxy_value" --build-arg "https_proxy=$https_proxy_value"); fi
	if [[ -n "$http_proxy_value" ]]; then args+=(--build-arg "HTTP_PROXY=$http_proxy_value" --build-arg "http_proxy=$http_proxy_value"); fi
	if [[ -n "$no_proxy_value" ]]; then args+=(--build-arg "NO_PROXY=$no_proxy_value" --build-arg "no_proxy=$no_proxy_value"); fi
	if [[ "$https_proxy_value$http_proxy_value" =~ (localhost|127\.0\.0\.1|\[::1\]) ]]; then
		args+=(--network host)
	fi
	if [[ -n "$https_proxy_value" && -z "$http_proxy_value" ]]; then
		args+=(--build-arg "DEBIAN_MIRROR=https://deb.debian.org")
	fi
	extra_ca="${ORACLE_EXTRA_CA_CERT:-${SSL_CERT_FILE:-}}"
	if [[ -n "$extra_ca" ]]; then
		[[ -f "$extra_ca" ]] || die "extra CA bundle '$extra_ca' does not exist"
		args+=(--secret "id=extra_ca,src=$extra_ca")
	fi

	log "building image $ORACLE_IMAGE"
	DOCKER_BUILDKIT=1 docker "${args[@]}" "$REPO_ROOT" >&2
	log "image $ORACLE_IMAGE ready"
	exit 0
fi

# ---- local mode ------------------------------------------------------------------------------
command -v composer > /dev/null 2>&1 || die "local mode needs composer on PATH"
command -v yarn > /dev/null 2>&1 || die "local mode needs yarn (v1, classic) on PATH"
[[ "$(yarn --version 2> /dev/null)" == 1.* ]] || die "local mode needs Yarn 1 (classic), found $(yarn --version 2> /dev/null); the legacy .yarnrc is Yarn 1 syntax"
command -v rsync > /dev/null 2>&1 || die "local mode needs rsync on PATH"

app="$ORACLE_LOCAL_APP_DIR"
mkdir -p "$app"
log "staging legacy app into $app"
# Same exclusions as Dockerfile.dockerignore, anchored at the repository root.
rsync -a --delete \
	--exclude=/.git --exclude=/.github --exclude=/.devtools --exclude=/.tx --exclude=/.vscode --exclude=/.idea \
	--exclude=/migration-plan --exclude=/oracle --exclude=/web --exclude=/data \
	--exclude=/packages --exclude=/public/packages --exclude=/embedded.txt --exclude=node_modules \
	"$REPO_ROOT/" "$app/"

stamp="$app/packages/.oracle-composer.lock"
if [[ $force == 1 || ! -f "$stamp" ]] || ! cmp -s "$app/composer.lock" "$stamp"; then
	log "composer install"
	(cd "$app" && { composer install --no-dev --no-interaction --no-progress --prefer-dist --optimize-autoloader \
		|| composer install --no-dev --no-interaction --no-progress --prefer-source --optimize-autoloader; }) >&2
	cp "$app/composer.lock" "$stamp"
fi

stamp="$app/public/packages/.oracle-yarn.lock"
if [[ $force == 1 || ! -f "$stamp" ]] || ! cmp -s "$app/yarn.lock" "$stamp"; then
	log "yarn install"
	(cd "$app" && yarn install --frozen-lockfile --non-interactive --ignore-engines) >&2
	cp "$app/yarn.lock" "$stamp"
fi
log "local app ready in $app"
