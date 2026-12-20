#!/bin/sh
set -eu
cd "$(dirname "$0")"
python3 study.py
python3 tests.py
python3 analyze.py
python3 plot.py
sha256sum -c expected.sha256
