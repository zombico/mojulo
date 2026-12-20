#!/bin/sh
set -eu
cd "$(dirname "$0")"
sha256sum -c frozen.txt
node prepare.mjs
node --test compatibility.test.mjs
node audit.mjs
cmp expected.json results.json
