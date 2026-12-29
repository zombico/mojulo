#!/usr/bin/env bash
# Regenerate the fields without rendering the upstream films or modifying Earth 10.
set -euo pipefail
cd "$(dirname "$0")"
root=$(cd ../../.. && pwd)
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
mkdir -p "$work/research/1228b"
ln -s "$root/control" "$work/control"
cp -r "$root"/research/1228b/{earth-09,earth-10,inherit-01} "$work/research/1228b/"
base=$work/research/1228b
(cd "$base/earth-10" && node --preserve-symlinks survey.mjs && python3 bed.py)
(cd "$base/inherit-01" && python3 transfer.py && node wind-cache.mjs)
cp "$base/earth-10/new.bin" one.bin
cp "$base/inherit-01/transfer/new.bin" two.bin
cp "$base/inherit-01/wind.bin" wind.bin
sha256sum -c fields.sha256
