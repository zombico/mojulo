#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
# Historical freeze lists refer to the exact pre-registry files.
(cd study18 && sed -e 's|  ../core.mjs$|  ../study20/core.before|' -e 's|  ../mandala.mjs$|  ../study20/mandala.before|' pinned.txt | sha256sum -c -)
(cd study19/operators && sed 's|  ../provider.mjs$|  ../../study20/provider.before|' freeze.txt | sha256sum -c -)
node --test conformance.test.mjs study19/provider.test.mjs
(cd study18 && node verify.mjs && cmp expected.json traces.json)
(cd study19 && node witness.mjs && cd operators && node score.mjs && node ablate.mjs)
(cd study20 && node --test registry.test.mjs && node check.mjs)
sha256sum -c study20/expected.sha256
