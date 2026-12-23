#!/usr/bin/env bash
# Run in a new scratch tree. Never write results over the recorded evidence.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
root=$(cd "$here/../.." && pwd)
out=$(mktemp -d "${TMPDIR:-/tmp}/virtual-studio.XXXXXXXX")
echo "Study workspace $out"
export TMPDIR="$out"
cd "$out"
case "${1:-quick}" in
  quick)
    cp -R "$here"/{studio-01,studio-02,studio-05,game-04} .
    (cd studio-01 && node test.mjs)
    (cd studio-02 && node test.mjs)
    (cd studio-05 && bash run.sh && python3 checks.py && python3 build.py && node smoke.cjs)
    set -- game-04
    ;;
  studio)
    cp -R "$here"/studio-0{3,4} .
    (cd studio-03 && bash verify.sh)
    (cd studio-04 && bash verify.sh)
    exit 0
    ;;
  art)
    cp -R "$here"/{art-01,art-02,studio-01,studio-02} .
    bash "$here/art.sh"
    exit 0
    ;;
  game-0[1-4]) cp -R "$here/$1" . ;;
  *) echo 'Use quick, studio, art, game-01, game-02, game-03 or game-04' >&2; exit 2 ;;
esac
cd "$1"
cp "$root"/control/lib/graph/gameworld/feel/{cards,kernel}.js .
cp "$root"/{LICENSE,NOTICE} .
case "$1" in
  game-01) node init.mjs; node experiment.mjs; node refine.mjs ;;
  game-02)
    node batch.mjs
    node test.mjs
    node tune.mjs
    node delayed.mjs
    for f in 10 20 30 40 60; do node wait.mjs "$f"; done
    node audit.mjs
    python3 scores.py
    python3 identity.py ;;
  game-03)
    node try.mjs
    sha256sum -c frozen.sha
    node grade.mjs
    node stress.mjs
    node sweep.mjs
    node final.mjs
    for i in 0 1 2; do node transfer.mjs "$i"; done ;;
  game-04)
    sha256sum -c frozen.sha
    node truth.mjs
    node contrast.mjs
    node grade.mjs
    node evidence.mjs
    node findings.mjs
    node "$here/regression.mjs"
    if [[ "${2:-}" == full ]]; then node verify.mjs; fi ;;
esac
python3 build.py
node smoke.cjs
echo "Viewer in $PWD"
