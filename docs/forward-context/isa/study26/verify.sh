#!/bin/sh
set -eu
cd "$(dirname "$0")"
python3 sweep.py
python3 boundary.py
python3 plot.py
sha256sum -c expected.sha256
