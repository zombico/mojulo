#!/bin/sh
set -eu
cd "$(dirname "$0")"
sh ../study21/verify.sh
node run.mjs
sha256sum -c expected.sha256
