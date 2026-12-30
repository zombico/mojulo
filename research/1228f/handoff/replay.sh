#!/usr/bin/env bash
# Pass the unpacked F06E test kit directory and a new output directory.
set -euo pipefail
here=$(cd -- "$(dirname -- "$0")" && pwd -P)
kit=$(cd -- "${1:?unpacked F06E test kit}" && pwd -P)
mkdir -- "${2:?new output directory}"
cd -- "$2"
root=$PWD
v=4.0.0-rc.3.f06e.1
export HOME="$root/work" MOJULO_UI_NO_FETCH=1 MOJULO_SEMANTIC_INDEX_DISABLED=1 npm_config_offline=true
unset SQLITE_PATH MOJULO_DATA_DIR
mkdir "$HOME"
(cd "$kit" && sha256sum -c "$here/../packaged/SHA256SUMS")
unzip -q "$kit/Mojulo-Work-$v.zip" -d plugin
launch="$root/plugin/skills/mojulo/scripts/candidate.sh"
bash "$launch" "$HOME" "$kit/Mojulo-$v.zip"
install="$HOME/.mojulo-rc/$v"
cli="$install/bin/mojulo-work"
src="$install/state/data/outcomes/maple_court"
python3 -B "$here/courtyard.py" create >create.json
python3 -B "$here/courtyard.py" edit >patch.json
"$cli" --version
"$install/bin/mojulo-world" --version
"$cli" orient >orientation.txt
"$cli" script recipes --list
html='{"ref":"maple_court","format":"html"}'
bundle='{"ref":"maple_court","format":"bundle"}'
"$cli" call create_sketch --json @"$root/create.json" >created.json
"$cli" call export_model --json "$html" >first-html.json
"$cli" script recipes --out "$root/before" --ref maple_court
"$cli" call export_model --json "$bundle" >first-bundle.json
cp -R "$src" v1
bash "$launch" "$HOME"
"$cli" script recipes --show maple_court >reopened.json
python3 -c 'import json; assert json.load(open("reopened.json"))["manifest"] == json.load(open("before/maple_court.json"))["manifest"]'
"$cli" call update_sketch --json @"$root/patch.json" >updated.json
"$cli" call export_model --json "$html" >last-html.json
cp -R "$src" htmlonly
"$cli" script recipes --out "$root/after" --ref maple_court
"$cli" call export_model --json "$bundle" >last-bundle.json
cp -R "$src" v2
python3 -B "$here/check.py" "$root" >checks.json

# CLI profile only. Use the same installed software with two empty homes.
export PATH="$install/Mojulo-$v/studio/node_modules/.bin:$PATH"
export HOME="$root/terminal" MOJULO_HOST=claude-code
mkdir "$HOME"
export MOJULO_HOME="$HOME/reopen"
mojulo call get_adapter --json '{}' >adapter.json
python3 -c 'import json; assert json.load(open("adapter.json"))["id"] == "claude-code"'
mojulo script recipes --in "$root/after"
mojulo call export_model --json "$html" >restored.json
cmp "$MOJULO_HOME/data/outcomes/maple_court/world.html" v2/world.html
export MOJULO_HOME="$HOME/replay"
mojulo script recipes --in "$root/before"
mojulo call update_sketch --json @"$root/patch.json" >replayed.json
mojulo call export_model --json "$bundle" >rebuilt.json
cmp "$MOJULO_HOME/data/outcomes/maple_court/maple_court.zip" v2/maple_court.zip
echo 'Both clean-home comparisons passed. See checks.json.'
