#!/usr/bin/env bash
# Verify optional builders in scratch. Preserve the checkout and the recorded evidence.
set -euo pipefail
cd "$(dirname "$0")"
src=$PWD
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
cp -R iris groundfall threshold workbench daylight forest urban river "$tmp/"
cd "$tmp"
(cd iris && python3 build.py && node audit.mjs && cmp audit.json "$src/iris/audit.json")
(cd groundfall && node build.mjs && node isolation.mjs && bash test.sh &&
  cmp sweep.json "$src/groundfall/sweep.json" && cmp checks.json "$src/groundfall/checks.json")
(cd threshold && python3 pack.py && cmp Threshold.html "$src/threshold/Threshold.html")
(cd workbench && python3 apply.py A B C &&
  for a in A B C; do cmp "$a/audit.json" "$src/workbench/$a/audit.json"; done)
(cd daylight && python3 -B audit.py)
(cd urban && sha256sum -c agents.sha256 && python3 -B check.py)
(cd river && python3 audit.py && cmp study.json "$src/river/study.json")
(cd forest && sha256sum -c agents.sha256 &&
  g++ -O3 -std=c++17 -march=native -fno-math-errno check.cpp -o check &&
  gzip -dc sample.bin.gz | ./check)
printf '%s\n' '1228d1 extended replay passed'
