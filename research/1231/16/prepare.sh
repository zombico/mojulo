#!/usr/bin/env bash
# Usage from the repo root: bash research/1231/16/prepare.sh F06E.zip EMPTY_DIR
set -euo pipefail
d=$(realpath "$(dirname "$0")")
source_archive=$(realpath "$1")
mkdir -p "$2"
out=$(realpath "$2")
test ! -e "$out/trial"
export HOME="$out/home" MOJULO_HOME="$out/home/state" MOJULO_SEMANTIC_INDEX_DISABLED=1 MOJULO_UI_NO_FETCH=1
export npm_config_offline=true NEXT_TELEMETRY_DISABLED=1 PYTHONDONTWRITEBYTECODE=1
mkdir -p "$HOME" "$out/trial/kit"
python3 -B "$d/candidate.py" "$source_archive" "$out/kit"
name=Mojulo-4.0.0-rc.4.1231.8
install_root=$(mktemp -d "${INSTALL_PARENT:-$out}/craft.XXXXXXXX")
unzip -q "$out/kit/$name.zip" -d "$install_root"
(cd "$install_root/$name" && sha256sum --quiet -c SHA256SUMS && node install.mjs)
ln -s "$install_root/$name/studio" "$out/studio"
ln -s "$out/studio" "$out/trial/kit/studio"
cp research/1228f/loop/visit.py "$out/trial/visit.py"
cp "$out/studio/node_modules/@mojulo/world-runtime/package.json" "$out/trial/pack.json"
for name in stage-node golden stage-review stage-matter standalone; do
  cmp "world/$name.mjs" "$out/studio/node_modules/@mojulo/world-runtime/world/$name.mjs"
done
cmp control/lib/mcp/tools/visual-observation.js "$out/studio/node_modules/mojulo/lib/mcp/tools/visual-observation.js"
"$out/studio/node_modules/.bin/mojulo-world" --version
