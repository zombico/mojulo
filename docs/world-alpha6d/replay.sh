#!/usr/bin/env bash
set -euo pipefail
src=$(cd "$(dirname "$0")" && pwd)
unset TEST
python "$src/observe.py"
node "$src/assembly.mjs"
node "$src/render.mjs" G
python "$src/review.py"
node "$src/build.mjs"
