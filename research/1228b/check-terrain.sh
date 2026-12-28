#!/usr/bin/env bash
# Optional Linux reference replay. All generated data lives in a disposable directory.
set -euo pipefail
src=$(cd "$(dirname "$0")" && pwd)
gpu="$src/../virtual-gpu-1228"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
export OMP_NUM_THREADS=3 OMP_THREAD_LIMIT=3 OPENBLAS_NUM_THREADS=1 PYTHONDONTWRITEBYTECODE=1
bash "$gpu/earth-05/check.sh"
bash "$gpu/earth-06/check.sh" >/dev/null
echo "PASS Earth 06 recorded budget and sensitivity replay"

cd "$tmp"
cp -R "$src"/{earth-07,earth-08,earth-10,inherit-01} .
(cd earth-07 && bash measure.sh && cmp scale.csv reference/scale.csv) || exit 1
echo "PASS Earth 07 six footprint measurements"
(cd earth-08 && bash audit.sh && cmp audit.csv reference/audit.csv) || exit 1
echo "PASS Earth 08 six local histories"

mkdir earth-09
cd earth-09
node "$src/earth-09/watershed.mjs" --check > watershed.log
cmp address.json "$src/earth-09/reference/address.json"
echo "PASS Earth 09 SQLite ancestry, fixed bank and 26 scales"

cd ../earth-10
node "$src/earth-10/survey.mjs"
cmp station.json ../earth-09/address.json
sha256sum -c reference/survey.sha256
python3 bed.py > bed.log
cmp audit.json reference/audit.json
python3 drain.py | tee drainage.txt
cmp drainage.txt reference/drainage.txt
echo "PASS Earth 10 original survey and downhill connectivity"

cd ../inherit-01
python3 transfer.py > transfer.log
cmp transfer/audit.json ../earth-10/reference/transfer.json
g++ -std=c++17 -O3 -fno-math-errno -march=native -fopenmp scene.cpp -o scene
node wind-cache.mjs > wind.cost
./scene 1 ../earth-10/new.bin passes > stages.rgb 2> stages.log
./scene 1 transfer/new.bin > second.rgb 2> second.log
python3 - <<'PY'
from hashlib import sha256
from pathlib import Path
import json
import numpy as np

def require(condition, message):
    if not condition:
        raise SystemExit(message)

original = json.loads(Path('timings.json').read_text())
for name, path in [('main', '../earth-10/new.bin'), ('second', 'transfer/new.bin')]:
    digest = sha256(Path(path).read_bytes()).hexdigest()
    require(digest == original[name]['terrain_sha256'], 'Wrong terrain for ' + name)
    print('PASS', name, digest)

def frames(name, count):
    shape = (count, 4, 540, 1920, 3)
    require(Path(name).stat().st_size == np.prod(shape), 'Incomplete frames in ' + name)
    return np.memmap(name, dtype='u1', mode='r', shape=shape)

stages = frames('stages.rgb', 8)
second = frames('second.rgb', 1)[0]
for view in range(4):
    left = stages[0,view,:,:960]
    for frame in stages[:,view]:
        require(np.array_equal(left, frame[:,:960]), 'Baseline changed between passes')
        require(np.ptp(frame[:,960:]) > 0, 'Empty pass')
    for frame in [stages[-1,view], second[view]]:
        require(not np.array_equal(frame[:,:960], frame[:,960:]), 'Panels identical')
    require(not np.array_equal(second[view,:,960:], stages[-1,view,:,960:]), 'Terrain change invisible')
for i in range(1,8):
    require(any(not np.array_equal(stages[i,v,:,960:], stages[i-1,v,:,960:]) for v in range(4)),
            'No visible change across all views in pass ' + str(i+1))
print('PASS Inheritance 01 four views, eight cumulative passes, fixed control and altered terrain')
PY
