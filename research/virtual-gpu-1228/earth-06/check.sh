#!/usr/bin/env bash
set -euo pipefail
src=$(cd "$(dirname "$0")" && pwd)
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
mkdir "$tmp/earth-06" "$tmp/earth-05"
cd "$tmp/earth-06"
cp -r "$src/../earth-05/reference" ../earth-05/
cp "$src/reference/"{audit,prices}.csv .
gzip -dc "$src/reference/states.txt.gz" >states.txt
python3 "$src/audit.py"
for name in summary sensitivity; do
  tr -d '\r' < "$name.csv" | cmp "$src/reference/$name.csv" -
done
