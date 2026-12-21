#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
sha256sum -c protocol.sha256 frozen.sha256
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
for pair in repeat theatre; do
  for role in earth sky; do
    work="$tmp/$pair-$role"
    mkdir -p "$work/revision"
    ln -s "$PWD/../.." "$work/source"
    cp "$pair/first/$role/"* "$work/"
    cp "$pair/second/$role/"* "$work/revision/"
    (
       cd "$work"
       for entry in *.mjs revision/*.mjs; do
          if test -f "$entry"; then echo "$pair $role $entry"; node "$entry"; fi
       done
       if test -f probe.py; then python3 -B probe.py; fi
    )
  done
done
python3 -B analyze.py
python3 -B build.py
