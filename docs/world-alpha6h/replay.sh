#!/usr/bin/env bash
set -euo pipefail
src=$(cd "$(dirname "$0")" && pwd)
node "$src/run.mjs"
node "$src/capture.mjs"
python "$src/measure.py"
for i in [01]-*-?????.png; do convert "$i" -sampling-factor 4:4:4 -quality 95 "${i%.png}.jpg"; done
node "$src/build.mjs"
