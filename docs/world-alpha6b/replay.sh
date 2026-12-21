#!/usr/bin/env bash
# Run from an output directory with reference.png. See README for dependencies.
set -euo pipefail
src=$(cd "$(dirname "$0")" && pwd)
unset HERO PICKS ROUTES_ONLY
node "$src/../world-alpha6/render.mjs" 2
python "$src/audit.py" --prepare
for pick in station primitives,railway primitives station,railway; do
  HERO=1 PICKS="$pick" node "$src/render.mjs"
  python "$src/audit.py" > "$pick.json"
  mv pass3-0.png "$pick.png"
done
node "$src/render.mjs" | tee checks.txt
python "$src/audit.py" > scores.json
for i in 1 2 3 4; do
  for j in 2 3; do
    convert "pass$j-$i.png" -resize 1080 -quality 90 "pass$j-$i.jpg"
  done
done
node "$src/build.mjs"
