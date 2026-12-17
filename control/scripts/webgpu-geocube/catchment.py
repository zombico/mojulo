"""Extract a north-first window of native GeoCube samples. Requires Pillow."""
from pathlib import Path
import json,sys
from PIL import Image
root=Path(sys.argv[1])
f=json.loads((root/'scene.json').read_text())['field']
im=Image.open(root/f['height'])
assert im.size==(f['nx'],f['ny']) and f['dx']==.5 and im.mode in ('I','I;16','I;16B')
x,y=round((4-f['x0'])/.5),f['ny']-1-round((23.5-f['y0'])/.5)
assert 0<=x<=im.width-80 and 0<=y<=im.height-45
data=dict(cell=.5,west=f['x0']+x*.5,north=f['y0']+(f['ny']-1-y)*.5,
          low=f['z0'],high=f['z1'],samples=list(im.crop((x,y,x+80,y+45)).getdata()))
Path(__file__).with_name('catchment.json').write_text(json.dumps(data,separators=(',',':'))+'\n')
