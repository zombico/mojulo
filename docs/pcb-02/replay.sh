#!/usr/bin/env bash
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
temp=$(mktemp -d)
trap 'rm -rf "$temp"' EXIT
cd "$here"
sha256sum -c frozen.sha256
(cd ../pcb-01 && sha256sum -c frozen.sha256)
ln -s "$here/../.." "$temp/source"
mkdir "$temp/revision"
cp earth/rehearsal.mjs sky/{probe.py,chapel.mjs} "$temp/revision"
node "$temp/revision/rehearsal.mjs"
python3 -B "$temp/revision/probe.py"
node "$temp/revision/chapel.mjs"
python3 -B analyze.py
python3 -B build.py
