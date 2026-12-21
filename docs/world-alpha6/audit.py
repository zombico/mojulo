"""Compare unwarped RGB renders in the reference pixel grid."""
from pathlib import Path
import json, hashlib
import numpy as np
from PIL import Image
ref=Path("reference.png")
assert hashlib.sha256(ref.read_bytes()).hexdigest()=="9e27d470c0d5f30a41cc72347d4a4153ae033b81ed842aa619c967b28cff194e"
def read(path):
    frame=Image.open(path)
    assert frame.size==(1536,1024)
    return np.asarray(frame.convert("RGB"),dtype=np.int16)
target=read(ref)
def compare(path):
    delta=np.abs(read(path)-target)
    return dict(mae=round(float(delta.mean()),2),within16=round(100*float((delta.max(2)<=16).mean()),2),
        exact=int((delta.max(2)==0).sum()),tiles=[[round(float(tile.mean()),2) for tile in np.split(row,6,axis=1)] for row in np.split(delta,4)])
print(json.dumps([compare(f"pass{i}-0.png") for i in (1,2)],indent=2))
