from pathlib import Path
import json,numpy as np,re
from PIL import Image
counts={int(p):int(t) for p,t in re.findall(r'Submitted (\d+).*?= (\d+)',Path('stats.log').read_text())}
shots=[line.split()[-1] for line in Path('shots').read_text().splitlines()]
def image(shot,p):
 return np.array(Image.open(f'{shot}{p}.ppm'),dtype=np.int16)
def diff(a,b):
 d=np.abs(a-b)
 return dict(over10=int((d.max(axis=2)>10).sum()),mean=float(d.mean()),peak=int(d.max()))
assert counts[19]<=counts[16] and len(counts)==4
data={'triangles':counts,'views':{}}
for shot in shots:
 imgs={p:image(shot,p) for p in counts}
 data['views'][shot]={key:diff(imgs[a],imgs[b]) for key,a,b in [('facade',16,17),('street',17,20),('distance',20,19),('combined',16,19)]}
 print(shot,[x['over10'] for x in data['views'][shot].values()])
Path('observed.json').write_text(json.dumps(data,indent=2))
