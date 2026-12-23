# Invoked from run.sh in the disposable workspace.
set -euo pipefail
cp "${THREE_BUILD:?Set THREE_BUILD to the absolute path of three@0.184.0/build}"/three.{core,module}.min.js art-01/base/
(
 cd art-01
 sha256sum -c three.sha
 bash rebuild.sh
 python3 audit.py
 node check.cjs
)
cp art-01/hill/base.png art-02/ref/
for k in A B C; do cp "art-01/$k/art.png" "art-02/ref/$k.png"; done
for k in A2 B3 C1; do cp "art-01/next/art${k:1}.png" "art-02/ref/old${k:0:1}.png"; done
mkdir -p studio-01/plates
for k in salt reed pine; do
 cp art-01/hill/* "art-02/$k/"
 (cd "art-02/$k" && python3 paint.py)
 cp "art-02/$k/art.png" "studio-01/plates/$k.png"
done
(cd art-02 && sha256sum -c freeze.txt && sha256sum -c final.sha && python3 measure.py && python3 build.py && node check.cjs)
cp art-01/next/art3.png studio-01/plates/ash.png
cp art-01/hill/base.png studio-01/plates/
(cd studio-01 && python3 build.py && node test.mjs && node ui-check.cjs)
cp art-01/B/art.png studio-02/source.png
cp art-01/bridge/tags.bin studio-02/
cd studio-02
sha256sum -c frozen.sha
python3 - <<'PY'
import json
from pathlib import Path
from render import render
for folder in map(Path,'ABC'):
 for line in (folder/'log.jsonl').read_text().splitlines():
  entry=json.loads(line)
  render(entry['code'],480 if entry['op']=='sample' else 1440).save(folder/entry['file'])
PY
python3 audit.py
node test.mjs
python3 build.py
node check.cjs
