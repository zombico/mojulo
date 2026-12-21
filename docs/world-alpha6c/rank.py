from PIL import Image
import numpy as np,json,hashlib
from pathlib import Path
assert hashlib.sha256(Path('reference.png').read_bytes()).hexdigest()=='9e27d470c0d5f30a41cc72347d4a4153ae033b81ed842aa619c967b28cff194e'
def rgb(file):return np.asarray(Image.open(file).convert("RGB"),np.int16)
def crop(a,v):
 x,y,r,b=v["rect"]
 return a[y:b,x:r]
if __name__=='__main__':
 e=abs(rgb('A0.png')-rgb('reference.png'))
 # Sum, so a large visible discrepancy outranks an isolated bright pixel.
 attention={k:int(crop(e,v).sum()) for k,v in json.load(open('scope.json')).items()}
 print(attention)
 Path('attention.json').write_text(json.dumps(attention))
