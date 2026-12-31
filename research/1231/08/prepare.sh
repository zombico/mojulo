#!/usr/bin/env bash
set -euo pipefail
root=$(git rev-parse --show-toplevel)
out=$(realpath "$2")
mkdir -p "$out/home" "$out/kit/studio"
test ! -e "$out/kit/studio/node_modules"
export npm_config_offline=true MOJULO_HOME="$out/home" MOJULO_SEMANTIC_INDEX_DISABLED=1 MOJULO_UI_NO_FETCH=1
cp -a "$1/kit/studio/node_modules" "$out/kit/studio/"
mods="$out/kit/studio/node_modules"
cd "$root"
cp research/1228f/loop/visit.py "$out/"
for f in lib/mcp/{server.js,catalysts/fit-sand-surface.md,tools/{sketches,sketch-model-export,visual-observation}.js} lib/graph/{sketch-vocab/{stage,greybox}.md,era/stage.js,form/room-light.js}; do
  cp "control/$f" "$mods/mojulo/$f"
  cmp "control/$f" "$mods/mojulo/$f"
done
node packages/world-runtime/pack.mjs "$out" > "$out/pack.json"
mv "$mods/@mojulo/world-runtime" "$out/old-runtime"
mkdir "$mods/@mojulo/world-runtime"
tar xf "$out"/mojulo-world-runtime-*.tgz -C "$mods/@mojulo/world-runtime" --strip-components=1
cmp world/stage-node.mjs "$mods/@mojulo/world-runtime/world/stage-node.mjs"
cmp world/standalone.mjs "$mods/@mojulo/world-runtime/world/standalone.mjs"
cmp world/golden.mjs "$mods/@mojulo/world-runtime/world/golden.mjs"
cmp research/1228f/loop/visit.py "$out/visit.py"
sha256sum "$out/visit.py" "$mods/mojulo/lib/mcp/tools/visual-observation.js"
"$mods/.bin/mojulo-world" --version
