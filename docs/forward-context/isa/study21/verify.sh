#!/bin/sh
set -eu
cd "$(dirname "$0")"
sha256sum -c pinned.txt
node prepare.mjs
node --test route.test.mjs
node trial.mjs
node graph.mjs
sha256sum -c expected.sha256
sh ../study20/verify.sh
