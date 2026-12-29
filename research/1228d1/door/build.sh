#!/usr/bin/env bash
# Rebuild the original 13-sample movement without a second copy of Groundfall.
set -euo pipefail
cd "$(dirname "$0")"
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
cp -R ../groundfall "$work/ground"
cp pose.mjs "$work/ground/export.mjs"
(cd "$work/ground" && node build.mjs && node export.mjs)
cp "$work/ground/ren.bin" .
python3 pack.py
