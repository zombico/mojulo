"""One after-the-fact shader intervention in a disposable export. Separate from agent scoring."""
from pathlib import Path
from PIL import Image
import json,sys,subprocess,hashlib,numpy as np
root=Path(sys.argv[1]).resolve()
here=Path(__file__).resolve().parent
source=root/'check/base-2-4/world.html'
page=source.read_text()
old='col = mix( col, vec3( 1.0, 0.96, 0.84 ), core ) * mix( vec3( 1.0 ), vTint, 0.35 );'
# Isolate tint response. Keep the same flame coverage, shader timing and bloom.
new='col = mix( vTint * vTint, vec3( 1.0 ), core );'
assert page.count(old)==1
control=root/'control.html'
control.write_text(page.replace(old,new))
assert source.read_text()==page
subprocess.run([sys.executable,here.parent/'20/replay.py',root,'direct=control.html'],check=True)
data={}
for name in ['base-2-2','base-2-4','direct']:
    folder=root/'check'/name
    im=Image.open(folder/'spawn.png').convert('RGB')
    receipt=json.loads((folder/'receipt.json').read_text())
    assert hashlib.sha256(im.tobytes()).hexdigest()==receipt['views']['spawn']
    rgb=np.array(im,dtype=np.int16)
    r,g,b=rgb[150:360,430:590].transpose(2,0,1)
    data[name]=dict(view=receipt['views']['spawn'],html=receipt['html'],
        warm=int(((r>=225)&(r-b>60)).sum()),cool=int(((b>=225)&(b-r>60)).sum()))
    if name=='base-2-4': original=rgb
    if name=='direct':
        delta=(original!=rgb).any(axis=2)
        delta[150:360,430:590]=False
        data[name]['outside']=int(delta.sum())
print(data)
(root/'flame.json').write_text(json.dumps(data,indent=2)+'\n')
