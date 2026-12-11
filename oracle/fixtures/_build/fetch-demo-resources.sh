#!/usr/bin/env bash
# One-off maintenance script (not part of the regular build): downloads the legacy demo resources
# (pictures and the equipment manual that DemoDataGeneratorService::PopulateDemoData() would fetch from
# releases.grocy.info) and stores size-reduced copies in demo-resources/.
#
# Why: the generator downloads these files on every fresh demo install, which needs network access and
# makes the fixture depend on a remote server. build.sh copies demo-resources/ into the data dir before
# the demo data is generated; the generator skips files that already exist. The originals are about
# 6.5 MB, so JPEGs are scaled down (longest side 480 px, quality 70) to keep the fixtures small.
# The committed files are the inputs of the build: rerunning this script is only needed if upstream changes.
#
# Usage: oracle/fixtures/_build/fetch-demo-resources.sh
source "$(dirname "${BASH_SOURCE[0]}")/lib.sh"

files=(
	productpictures/cookies.jpg productpictures/cucumber.jpg productpictures/gummybears.jpg
	productpictures/paprika.jpg productpictures/tomato.jpg
	equipmentmanuals/loremipsum.pdf
	recipepictures/pizza.jpg recipepictures/sandwiches.jpg recipepictures/pancakes.jpg
	recipepictures/spaghetti.jpg recipepictures/chocolate_sauce.jpg recipepictures/pancakes_chocolate_sauce.jpg
)

tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
dest="$FIXTURES_BUILD_DIR/demo-resources"
for f in "${files[@]}"; do
	mkdir -p "$tmp/${f%/*}"
	curl -sSfL -o "$tmp/$f" "https://releases.grocy.info/demoresources/${f##*/}"
done
rm -rf "$dest"
mkdir -p "$dest"
cp -r "$tmp"/. "$dest"/
run_php "$FIXTURES_BUILD_DIR/shrink-images.php" "$dest"
log "demo resources written to $dest"
