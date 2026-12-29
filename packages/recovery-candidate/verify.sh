#!/usr/bin/env bash
# Verify a clean Linux kit independently of the staging install and vendor cache.
set -euo pipefail
kit=$(realpath -e "${1:?Pass the unpacked candidate kit}")
test -f "$kit/SHA256SUMS"
test ! -e "$kit/studio"
work=$(mktemp -d "${TMPDIR:-/tmp}/mojulo kit.XXXXXXXX")
trap 'rm -rf -- "$work"' EXIT
cp -R "$kit/." "$work/"
cd "$work"
sha256sum --quiet --check SHA256SUMS
export HOME="$work" npm_config_offline=true npm_config_update_notifier=false
unset NODE_PATH NODE_OPTIONS MOJULO_HOME MOJULO_DATA_DIR SQLITE_PATH
node install.mjs
node world.test.mjs studio
node adapters.test.mjs studio
python3 -B recovery-tests.py studio
sha256sum --quiet --check SHA256SUMS
