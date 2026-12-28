#!/usr/bin/env bash
set -eu
# Start in the root of a fresh disposable archive with control dependencies installed.
python3 - <<'PY'
from pathlib import Path
p=Path('control/next.config.mjs')
s=p.read_text()
assert 'webpackMemoryOptimizations' not in s
p.write_text(s.replace("output: 'standalone',","output: 'standalone',\n  experimental: { cpus: 1, webpackBuildWorker: true, webpackMemoryOptimizations: true },").replace('    config.plugins.push(new webpack.IgnorePlugin({','    config.cache = false;\n    config.plugins.push(new webpack.IgnorePlugin({'))
PY
cd control
export MALLOC_ARENA_MAX=2 CIRCLE_NODE_TOTAL=2 NEXT_TELEMETRY_DISABLED=1 NODE_OPTIONS="--max-old-space-size=3800 --max-semi-space-size=8" UV_THREADPOOL_SIZE=2 RAYON_NUM_THREADS=2
ulimit -c 0
node node_modules/next/dist/bin/next build --webpack
cd ui-package
MOJULO_UI_REUSE_BUILD=1 npm pack --pack-destination "$(realpath ../..)" --foreground-scripts --loglevel=warn
