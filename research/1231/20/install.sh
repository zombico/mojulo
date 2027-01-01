#!/usr/bin/env bash
# One use per empty directory. Pass the studio archive, then a new path.
set -euo pipefail
zip=$(realpath "$1")
out=$(realpath -m "$2")
test "$(sha256sum "$zip" | cut -d' ' -f1)" = a364e6e811af283f378054d561cd23731a8b778209b970214279afde2ea660e6
mkdir "$out"
cp "$(dirname "$0")/../../1228f/loop/visit.py" "$out/visit.py"
cd "$out"
export HOME="$out/setup" MOJULO_HOME="$out/setup/state" npm_config_offline=true MOJULO_UI_NO_FETCH=1 MOJULO_SEMANTIC_INDEX_DISABLED=1
mkdir setup
unzip -q "$zip"
mv Mojulo-4.0.0-rc.4.1231.9 kit
cd kit
sha256sum --quiet -c SHA256SUMS
node install.mjs
