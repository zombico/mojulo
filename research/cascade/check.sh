#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
node ../../docs/pcb-04/test.mjs
node ../pcb-integration-01/test.mjs
node ../pcb-integration-02/test.mjs
node verify.mjs
node archives.mjs
node test.mjs
(cd play && "${PYTHON:-python3}" build.py)
if [[ ${FULL:-0} == 1 ]]; then
  "${PYTHON:-python3}" paths.py new
  "${PYTHON:-python3}" paths.py old
  "${PYTHON:-python3}" impact.py
  node sweep.mjs a b c apassages cnavigator dcourses eroutes fatlas
  "${PYTHON:-python3}" check.py new a b c
  "${PYTHON:-python3}" check.py old a b c
  "${PYTHON:-python3}" extras.py
fi
if [[ ${BROWSER:-0} == 1 ]]; then
  (cd play && "${PYTHON:-python3}" playtest.py)
fi
