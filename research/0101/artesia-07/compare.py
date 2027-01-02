"""Build a standalone before/after viewer from two sets of direct WebGL frames."""
from pathlib import Path
import json,sys,base64
def url(path):
 return 'data:image/jpeg;base64,'+base64.b64encode(path.read_bytes()).decode()
before,after=map(Path,sys.argv[1:3])
pairs=[]
for name in ['Meadow970','Meadow1591','Meadow2352','title0','Water00']:
 a,b=[url(p/(name+'.jpg')) for p in [before,after]]
 assert a!=b
 pairs.append([a,b])
Path('Lagoona-In-Bloom.html').write_text(Path('compare.html').read_text().replace('FRAME_PAIRS',json.dumps(pairs)))
