#!/usr/bin/env bash
set -euo pipefail
src=$(cd "$(dirname "$0")" && pwd)
unset TEST EXTRA
node "$src/select.mjs"
node "$src/render.mjs" A
python "$src/rank.py"
node "$src/render.mjs" B C D E F
node "$src/bench.mjs"
bash "$src/pack.sh"
node "$src/decision.mjs"
