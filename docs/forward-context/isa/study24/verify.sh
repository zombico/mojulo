#!/bin/sh
set -eu
cd "$(dirname "$0")"
node --test ../study23/guard.test.mjs
node run.mjs
sha256sum -c expected.sha256
