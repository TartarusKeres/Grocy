# syntax=docker/dockerfile:1
#
# Legacy Grocy (PHP) for the migration oracle (P0-01).
# Build context: the repository root (see Dockerfile.dockerignore). Build with ./build.sh.
#
# The image holds PHP 8.5 with the extensions Grocy needs, libfaketime, and a copy of the legacy
# application with its composer (packages/) and yarn (public/packages/) dependencies.
# The runner scripts (serve.sh, router.php, bootstrap.php) are mounted at /oracle at run time,
# the data directory at /data.

ARG PHP_IMAGE=php:8.5-cli-trixie
ARG COMPOSER_IMAGE=composer:2

# Optional build inputs (all empty by default; build.sh sets them only when needed):
#   DEBIAN_MIRROR       replaces http://deb.debian.org in the apt sources (e.g. https://deb.debian.org)
#   secret "extra_ca"   an extra CA bundle (PEM) trusted during the build, e.g. for a TLS-inspecting proxy

FROM ${COMPOSER_IMAGE} AS composer-bin

# ---------------------------------------------------------------- PHP runtime
FROM ${PHP_IMAGE} AS php-base
ARG DEBIAN_MIRROR=
RUN --mount=type=secret,id=extra_ca,required=false \
	set -eux; \
	if [ -s /run/secrets/extra_ca ]; then \
		cp /run/secrets/extra_ca /usr/local/share/ca-certificates/oracle-build-extra-ca.crt; \
		update-ca-certificates; \
	fi; \
	if [ -n "$DEBIAN_MIRROR" ]; then \
		sed -i "s#http://deb.debian.org#${DEBIAN_MIRROR}#g" /etc/apt/sources.list.d/debian.sources; \
	fi; \
	apt-get update; \
	apt-get install -y --no-install-recommends \
		libfaketime sqlite3 git unzip \
		libicu-dev libpng-dev libjpeg62-turbo-dev libfreetype-dev libwebp-dev; \
	docker-php-ext-configure gd --with-jpeg --with-freetype --with-webp; \
	docker-php-ext-install -j"$(nproc)" gd intl; \
	ln -s "$(ls /usr/lib/*/faketime/libfaketime.so.1 | head -n1)" /usr/local/lib/libfaketime.so.1; \
	rm -rf /var/lib/apt/lists/*; \
	php -r 'foreach (["fileinfo","pdo_sqlite","gd","ctype","intl","zlib","mbstring"] as $e) { if (!extension_loaded($e)) { fwrite(STDERR, "missing extension $e\n"); exit(1); } }'; \
	php -r 'exit(class_exists("Pdo\\Sqlite") ? 0 : 1);'
COPY --from=composer-bin /usr/bin/composer /usr/local/bin/composer

# ---------------------------------------------------------------- frontend packages (yarn, public/packages)
# Debian's nodejs + Yarn 1 (classic) from npm. Yarn 1 is required: it reads the legacy .yarnrc
# (modules folder public/packages). Debian's own "yarnpkg" package is Yarn 4 and ignores it.
FROM php-base AS yarn-deps
ARG YARN_VERSION=1.22.22
RUN --mount=type=secret,id=extra_ca,required=false \
	set -eux; \
	apt-get update; \
	apt-get install -y --no-install-recommends nodejs npm; \
	rm -rf /var/lib/apt/lists/*; \
	if [ -s /run/secrets/extra_ca ]; then export NODE_EXTRA_CA_CERTS=/run/secrets/extra_ca; fi; \
	npm install -g "yarn@${YARN_VERSION}"; \
	yarn --version
WORKDIR /grocy
COPY package.json yarn.lock .yarnrc ./
RUN --mount=type=secret,id=extra_ca,required=false \
	set -eux; \
	if [ -s /run/secrets/extra_ca ]; then export NODE_EXTRA_CA_CERTS=/run/secrets/extra_ca; fi; \
	if [ -n "${HTTPS_PROXY:-${https_proxy:-}}" ]; then yarn config set https-proxy "${HTTPS_PROXY:-${https_proxy}}"; fi; \
	# --ignore-engines: the packages are browser assets copied as-is; Node only runs Yarn here
	# (e.g. @zxing/library declares node >= 24, Debian trixie ships node 20).
	yarn install --frozen-lockfile --non-interactive --ignore-engines --network-timeout 600000; \
	test -d public/packages/jquery

# ---------------------------------------------------------------- legacy app + composer packages
FROM php-base AS app
WORKDIR /grocy
COPY composer.json composer.lock ./
# (an extra build CA is already in the system trust store of php-base)
# Dist archives come from api.github.com; where that host is unreachable (rate limit, proxy policy)
# fall back to git clones of the same locked references.
RUN set -eux; \
	export COMPOSER_ALLOW_SUPERUSER=1; \
	composer install --no-dev --no-interaction --no-progress --prefer-dist --no-autoloader \
	|| composer install --no-dev --no-interaction --no-progress --prefer-source --no-autoloader
COPY . .
COPY --from=yarn-deps /grocy/public/packages ./public/packages
RUN set -eux; \
	COMPOSER_ALLOW_SUPERUSER=1 composer dump-autoload --no-dev --optimize; \
	rm -f /usr/local/share/ca-certificates/oracle-build-extra-ca.crt; \
	update-ca-certificates --fresh > /dev/null; \
	rm -f embedded.txt; \
	chmod -R a+rX /grocy

ENV ORACLE_APP_DIR=/grocy \
	GROCY_DATAPATH=/data \
	ORACLE_LISTEN=0.0.0.0:8080 \
	ORACLE_FAKETIME_LIB=/usr/local/lib/libfaketime.so.1
EXPOSE 8080
VOLUME ["/data"]
CMD ["bash", "/oracle/serve.sh"]
