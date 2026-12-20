"""Run from the unpacked Study-46.zip directory with Python, NumPy and pandas."""
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path.cwd()))
from index45 import area, cap, clear, sight
import numpy as np
import pandas as pd

# Geometry repeats for the three colours. Store each shape once.
masks = np.sum(sight.astype(int) * (1 << np.arange(9))[None, :, None, None], axis=1)
measurements = [
    [[float(area[i, j]), float(clear[i, j]), *masks[:, i, j].tolist()]
     for j in range(0, 486, 3)]
    for i in range(3)
]
cases = [[r.south, r.middle, r.north, r.footprints, r.shapes]
         for r in pd.read_csv('catalog.csv').itertuples() if r.group == 'new']
print(json.dumps(dict(cap=cap, measurements=measurements, cases=cases),
                 separators=(',', ':'), allow_nan=False))
