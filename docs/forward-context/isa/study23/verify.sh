#!/bin/sh
set -eu
cd "$(dirname "$0")"
node --test guard.test.mjs
node run.mjs
sha256sum -c expected.sha256
