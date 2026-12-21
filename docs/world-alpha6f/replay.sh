#!/usr/bin/env bash
set -euo pipefail
src=$(cd "$(dirname "$0")" && pwd)
test -s reference.png
node "$src/render.mjs"
node "$src/audit.mjs"
python "$src/measure.py"
for i in [ABCDE][0-4].png; do convert "$i" -sampling-factor 4:4:4 -quality 93 "${i%.png}.jpg"; done
node "$src/build.mjs"
