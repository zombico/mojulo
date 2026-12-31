#!/usr/bin/env bash
# Second, independent extraction through the private Work launcher.
set -euo pipefail
kit=$(realpath "$1")
mkdir "$2"
run=$(realpath "$2")
version=4.0.0-rc.4.1231.1
export HOME="$run/home" MOJULO_UI_NO_FETCH=1 MOJULO_SEMANTIC_INDEX_DISABLED=1 npm_config_offline=true
mkdir "$HOME" "$run/work"
cd "$kit"
sha256sum -c SHA256SUMS
unzip -q "Mojulo-Work-$version.zip" -d "$run/plugin"
installer="$run/plugin/skills/mojulo/scripts/candidate.sh"
bash "$installer" "$run/work" "$kit/Mojulo-$version.zip"
launcher="$run/work/.mojulo-rc/$version/bin/mojulo-work"
"$launcher" --version
"$launcher" orient > "$run/orient.txt"
grep -q 'create_sketch' "$run/orient.txt"
bash "$installer" "$run/work"
"$launcher" call prime_world --json '{"op":"list"}' > "$run/probe.json"
node - "$run/probe.json" "$version" <<'JS'
const result=require(process.argv[2]),assert=require('node:assert/strict')
assert.equal(result.runtime.source,'package')
assert.equal(result.runtime.version,process.argv[3])
assert.deepEqual(result.refs,[])
console.log('PASS isolated Work launcher, reuse, orientation and runtime')
JS
