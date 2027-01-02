#!/usr/bin/env bash
# Run from a matching checkout with Node 24, control dev dependencies and Python 3.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
src="$(cd "$here/../../../control" && pwd)"
kit="${1:?Supply an extracted package folder with its dependencies}"
work="${2:?Supply a new directory outside the checkout}"
mkdir "$work"
node "$here/snapshot.mjs" "$kit" "$work/installed.json"
node "$here/candidates.mjs" "$src" "$work/installed.json" "$work/source.json"
python3 -B "$here/inventory.py" "$kit" "$work/installed.json" "$work/source.json" "$work/records" "$work/study.sqlite"
