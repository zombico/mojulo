"""Assemble the measured comparison, the unchanged revised page and both editable exports."""
import sys,base64,json,hashlib,shutil
from pathlib import Path
from zipfile import ZipFile,ZIP_DEFLATED
from PIL import Image
root,dest=map(Path,sys.argv[1:])
here=Path(__file__).resolve().parent
r=json.loads((root/'results.json').read_text())
def sha(raw):return hashlib.sha256(raw).hexdigest()
pics=[]
for k in ['first','inherit','final']:
    folder=root/'check'/k
    frames={}
    for key,h in r['replays'][k]['views'].items():
        p=folder/(key+'.png')
        assert sha(Image.open(p).convert('RGB').tobytes())==h
        frames[key]='data:image/png;base64,'+base64.b64encode(p.read_bytes()).decode()
    pics.append(frames)
dest.mkdir(exist_ok=True)
template=(here/'viewer.html').read_text()
def js(d):return json.dumps(d,separators=(',',':')).replace('<',r'\u003c')
(dest/'1231-20-The-Stranger-at-the-Door.html').write_text(template.replace('/*DATA*/',js(r)).replace('/*IMAGES*/',js(pics)))
bundle=dest/'1231-20-Last-Call.zip'
with ZipFile(bundle,'w',compression=ZIP_DEFLATED) as z:
    for folder,title,key in [('parcel','01-MCP','source'),('revised','02-CLI','revision')]:
        for f,h in r[key]['files'].items():
            p=root/folder/f
            assert sha(p.read_bytes())==h
            z.write(p,title+'/'+f)
    z.write(root/'results.json','evidence.json')
    z.writestr('START-HERE.txt','''Last Call  /  1231 x 20

Open 01-MCP/world.html to walk through the original workshop.
Open 02-CLI/world.html to visit the revision. No server is required.
Drag to orbit. The steel press partially hides the revised lamp from the opening view.
Drag left over the scene to see it from the right. Use spawn to return.

Each folder contains the original exported recipe, model, README and page.
Use recipe.json to continue editing in Mojulo. The local project IDs differ.
The included measurements cover this study only.
''')
with ZipFile(bundle) as z:
    assert z.testzip() is None and len(z.namelist())==10
shutil.copyfile(root/'revised/world.html',dest/'1231-20-Last-Call.html')
