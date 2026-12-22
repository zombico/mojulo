#!/bin/sh
set -eu
cd "$(dirname "$0")"
(cd H7 && node run.mjs)
(cd H11 && node bake.js && node integration.mjs)
(cd H16 && node bake.mjs && node verify.mjs)
(cd H18 && node inherit.mjs && node sample.mjs && node head.mjs &&
 node build.mjs && node --test ensoul.test.mjs && node executor-test.mjs &&
 node verify.mjs && node viewer-test.mjs)
