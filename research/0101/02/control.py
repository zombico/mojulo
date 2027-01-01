"""Separate scripted re-import of the archived 21 stage. No visitor calls."""
from record import here, root, read, digest, reference, source, without_palette, previous
import json, subprocess, sys
from PIL import Image
run = root/'east'
log = run/'logs/5'
recipe = read(here/'resolved.json')
assert without_palette(recipe)==source
def cli(*args):
    subprocess.run([sys.executable,run/'visit.py','5',*args],check=True,stdout=subprocess.DEVNULL)
if '--render' in sys.argv:
    cli()
    cli('mojulo','call','create_sketch','--json',json.dumps(dict(title='Continuity control',manifest=recipe)))
    ref = json.JSONDecoder().raw_decode((log/'reply-1').read_text())[0]['ref']
    cli('mojulo','call','export_model','--json',json.dumps(dict(ref=ref,format='html')))
    subprocess.run([sys.executable,previous.parent/'20/replay.py',root,'control='+str(log/'page-2.html')],
                   check=True,stdout=subprocess.DEVNULL)
assert read(log/'recipe-2.json')==recipe
assert [c['exit'] for c in read(log/'calls.json')]==[0,0]
f = root/'check/control'
receipt = read(f/'receipt.json')
assert receipt['html']==digest((log/'page-2.html').read_bytes())
assert not receipt['external'] and not receipt['errors']
for lens,key in receipt['views'].items():
    assert digest(Image.open(f/(lens+'.png')).convert('RGB').tobytes())==key
print(json.dumps(dict(sample=receipt,match=receipt['views']==reference['views']),indent=2))
