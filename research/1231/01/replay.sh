#!/usr/bin/env bash
# Linux x64. Use a new destination outside the checkout. No live profile or registry.
set -euo pipefail
: "${MOJULO_CHROMIUM:?Set the absolute path to a local Chromium executable}"
test -x "$MOJULO_CHROMIUM"
root=$(git rev-parse --show-toplevel)
inputs=$(realpath "$1")
mkdir "$2"
run=$(realpath "$2")
here="$root/research/1231/01"
ref=d5fcd758ae2029ef911dbfb36b9e6dbd21060547
export PYTHONDONTWRITEBYTECODE=1 MOJULO_HOME="$run/state" HOME="$run/home" MOJULO_UI_NO_FETCH=1 MOJULO_SEMANTIC_INDEX_DISABLED=1
mkdir "$HOME"
python3 "$here/archive.py" "$inputs/Mojulo-F07C.html"
cd "$inputs"
echo '0564a791906a94f0b0ce96d1251c4bc19231f035540c8d49f11a675b69384c22  Mojulo-4.0-F06E-Test-Kit.zip' | sha256sum -c -
unzip -q Mojulo-4.0-F06E-Test-Kit.zip -d "$run/archive"
cd "$run/archive"
sha256sum -c "$root/research/1228f/packaged/SHA256SUMS"
unzip -q Mojulo-4.0.0-rc.3.f06e.1.zip
mv Mojulo-4.0.0-rc.3.f06e.1 ../kit
cd ../kit
sha256sum -c SHA256SUMS > ../inventory.log
node install.mjs
cd ..
for path in lib/mcp/{server.js,catalysts/fit-sand-surface.md,tools/{sketches,sketch-model-export,visual-observation}.js} lib/graph/sketch-vocab/{stage,greybox}.md; do
  git -C "$root" show "$ref:control/$path" > "kit/studio/node_modules/mojulo/$path"
done
for path in visit.py smoke.py contract.mjs no-browser.mjs; do
  git -C "$root" show "$ref:research/1228f/loop/$path" > "$path"
done
node contract.mjs
node --import ./no-browser.mjs contract.mjs --no-browser
python3 smoke.py
for slot in 25 26; do
  python3 visit.py "$slot" >/dev/null
  for item in stage greybox; do
    if [[ $slot == 25 ]]; then
      python3 visit.py 25 mojulo call get_sketch_vocab --json "{\"id\":\"$item\"}" >/dev/null
    else
      python3 visit.py 26 call pack_diagram "{\"tool\":\"get_sketch_vocab\",\"args\":{\"id\":\"$item\"}}" >/dev/null
    fi
  done
done
python3 "$here/lamp.py" "$run" 21
python3 "$here/lamp.py" "$run" 23 "$inputs/Mojulo-F07C.html"
python3 "$here/check.py" "$inputs/Mojulo-F07C.html" "$run"
