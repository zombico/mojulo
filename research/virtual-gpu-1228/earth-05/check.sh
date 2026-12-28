#!/usr/bin/env bash
set -euo pipefail
src="$(cd "$(dirname "$0")" && pwd)"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
cd "$tmp"
for name in birch maple pine; do
  convert "$src/../atlas/baked/$name.webp" -trim +repage -resize 160x160! -depth 8 "rgba:$name.raw"
done
sed '/^int main/,$d' "$src/experiment" > common
cat "$src/base.cpp" "$src/close.h" common "$src/poses.cpp" > poses.cpp
g++ -I"$src" -std=c++17 -O3 -ffp-contract=off -fno-math-errno -fopenmp poses.cpp -o compare
./compare | node "$src/compare.mjs"
