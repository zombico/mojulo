"""Replay Urban 03 encoders against captured inputs without a GPU."""
from pathlib import Path
import gzip, hashlib, json, runpy
import numpy as np

def load(name, dtype, shape):
    return np.frombuffer(gzip.decompress(Path(name+'.gz').read_bytes()), dtype).reshape(shape)

# The four canal variants had byte-identical height maps on export.
# The lamp changes reside in the separate geometry.
grid = load('canal.map','<u4',(1728,2688))
route = runpy.run_path('drift/pack.py')['route']
routes = json.loads(Path('routes.json').read_text())
count = 0
for method in ('quartz','iris','mica','reed','drift'):
    pack = None if method == 'quartz' else runpy.run_path(method+'/pack.py')['pack']
    for _, name, size, expected, _ in json.loads(Path('packed/'+method+'.json').read_text()):
        boxes = load(name+'.boxes','<f4',(-1,7))
        selected = route(boxes)
        assert routes[name] == ('drift' if selected == 'dark' else selected)
        source = load('lake.map','<u4',grid.shape) if name == 'lake' else grid
        result = pack(source.copy(),boxes.copy()) if pack else source
        assert result.nbytes == size and hashlib.sha256(result.tobytes()).hexdigest() == expected, (method,name)
        count += 1
assert count == 25
print('Urban 03: 25 packed maps and five routes reproduced.')
