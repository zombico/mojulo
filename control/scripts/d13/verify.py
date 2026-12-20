import json
from pathlib import Path
from PIL import Image,ImageChops
root=Path('final')
frames=json.loads((root/'history.json').read_text())['frames']
gpu=json.loads((root/'gpu.json').read_text())
assert len(frames)==27 and len(dict(gpu))==len(gpu)==12
for key,values in gpu:
 cam,c,t,m,cut=key.split('-')
 rows=frames[int(c)*9+int(t)]['samples']
 assert len(rows)==8
 for i,r in enumerate(rows.values()):assert values[4*i:4*i+2]==[r['mm'],r['access']]
 assert Image.open(root/(key+'.png')).size==(1536,864)
print('96 GPU samples agree')
def compare(a,b):
 x,y=[Image.open(root/(k+'.png')).convert('RGB') for k in (a,b)]
 diff=ImageChops.difference(x,y)
 box=diff.getbbox()
 assert box
 print(a,b,box)
 return box
for cam in ['Cargo','Window','Landing']:
 compare(cam+'-0-4-5-0',cam+'-0-4-6-0')
 compare(cam+'-0-4-6-0',cam+'-0-4-0-0')
compare('Landing-0-4-0-0','Landing-1-4-0-0')
