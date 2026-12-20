#!/bin/sh
set -eu
cd "$(dirname "$0")"

node build.mjs
python capture.py
python verify.py
python measure.py
python compare.py
python check.py
