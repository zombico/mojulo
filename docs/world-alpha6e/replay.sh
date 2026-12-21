#!/usr/bin/env bash
set -euo pipefail
src=$(cd "$(dirname "$0")" && pwd)
node "$src/render.mjs" base railSmall railLarge railReverse poolSmall poolLarge poolReverse townSmall townLarge townReverse
python "$src/audit.py"
python "$src/choose.py"
node "$src/render.mjs" exposure unlit turn trial
python "$src/follow.py"
node "$src/build.mjs"
