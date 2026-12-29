#!/usr/bin/env bash
# Run inside a fresh, trusted source archive outside a Git checkout.
set -euo pipefail
base=$(cd "$(dirname "$0")/../.." && pwd)
cd "$base"
test ! -e .git || { echo 'Use an extracted source archive.' >&2;exit 1; }
out=$(realpath -m "${1:?Pass a new output directory}")
test ! -e "$out"
mkdir -p "$out"/{packages,check}
export npm_config_update_notifier=false NEXT_TELEMETRY_DISABLED=1
if [ ! -d control/node_modules ];then (cd control && npm ci --ignore-scripts --no-audit --no-fund);fi
node packages/recovery-candidate/stage.mjs --staging-copy
node packages/world-runtime/pack.mjs "$out/packages"
(cd control && node scripts/stage-ui-package.mjs --check && npm pack --pack-destination "$out/packages" --foreground-scripts --loglevel=warn)
bash packages/recovery-candidate/build-ui.sh
version=$(node --input-type=module -e "import {version} from './packages/recovery-candidate/version.mjs';process.stdout.write(version)")
mv "mojulo-ui-$version.tgz" "$out/packages/"
(cd "$out/check" && npm install --ignore-scripts --no-audit --no-fund ../packages/*.tgz)
node packages/recovery-candidate/assemble.mjs "$out/check" "$out/kit" "$(npm config get cache)"
(cd "$out/kit" && find . -type f ! -name SHA256SUMS -print0 | sort -z | xargs -0 sha256sum > SHA256SUMS)
bash packages/recovery-candidate/verify.sh "$out/kit"
echo "Verified candidate media in $out/kit"
