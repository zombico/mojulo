#!/bin/sh
set -eu
cd "$(dirname "$0")"
python3 stress.py
python3 sweep.py
sha256sum -c expected.sha256
python3 plot.py
