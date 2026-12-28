#!/usr/bin/env bash
set -eu
root="$(cd "$(dirname "$0")/../../.." && pwd)"
cd "$root"
dest="${1:-sand-03-run}"
mkdir "$dest"
dir=research/virtual-gpu-1228/sand
bash "$dir/compile.sh" "$dest/surface"
cd "$dest"
mkdir still
node "$root/$dir/model.mjs"
if [ "${2:-}" = movie ]; then
  bash "$root/$dir/movie.sh"
else
  for i in 0 1 2 3 4 5; do OMP_NUM_THREADS=3 ./surface "$i" < surface.txt; done
fi
node "$root/$dir/audit.mjs" --html
