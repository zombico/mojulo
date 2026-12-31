"""Replay the F07C six-call operator control using the original adapter and a fresh home."""
from pathlib import Path
import json, sys, hashlib, subprocess, time
from PIL import Image,ImageChops
repo=Path(__file__).resolve().parents[3]
craft=repo/'research/1228f/craft'
source=json.loads((craft/'verification.json').read_text())['lamp']
root=Path(sys.argv[1]).resolve()
slot=int(sys.argv[2]) if len(sys.argv)>2 else 21
assert slot%2==1
if len(sys.argv) > 3:
    from archive import restore
    source['inputs'][0]['manifest'] = restore(sys.argv[3])[21,2]
folder=root/'logs'/str(slot)
if folder.exists(): raise SystemExit('Use a new visit slot')
def invoke(*args):
    return subprocess.run([sys.executable,'visit.py',str(slot),*args],cwd=root,check=True,stdout=subprocess.DEVNULL)
invoke()
ref=None
log=[]
for n,(tool,request) in enumerate(zip(['create_sketch','export_model','update_sketch','export_model','update_sketch','export_model'],source['inputs'],strict=True),1):
    if ref: request['ref']=ref
    start=time.monotonic()
    invoke('mojulo','call',tool,'--json',json.dumps(request))
    reply=(folder/f'reply-{n}').read_text()
    event=dict(n=n,tool=tool,seconds=round(time.monotonic()-start,3))
    assert json.loads((folder/'calls.json').read_text())[-1]['exit']==0,reply[:300]
    result=json.JSONDecoder().raw_decode(reply.lstrip())[0]
    if not ref: ref=result['ref']
    if 'ref' in result: assert result['ref']==ref
    if tool=='export_model':
        html=(folder/f'page-{n}.html').read_bytes()
        obs=result['observation']
        event.update(sha256=hashlib.sha256(html).hexdigest(),bytes=len(html),captured=obs['captured'],
                     normalMaps=html.count(b'"normal":"data:image'))
        assert obs['sha256']==event['sha256']
        if obs['captured']:
            frame=(folder/f'frame-{n}.png').read_bytes()
            event['image']=hashlib.sha256(frame).hexdigest()
        else: event['reason']=obs.get('reason')
    log.append(event)
    print(event,flush=True)
report=dict(kind='operator control',slot=slot,events=log,ref=ref)
if all((folder/f'frame-{n}.png').exists() for n in [2,4]):
    a,b=[Image.open(folder/f'frame-{n}.png').convert('RGB') for n in [2,4]]
    diff=ImageChops.difference(a,b)
    mask=ImageChops.lighter(*diff.split()[:2])
    mask=ImageChops.lighter(mask,diff.split()[2]).point(lambda v:255 if v>12 else 0)
    report['hue']=dict(size=a.size,changed=mask.histogram()[255],box=mask.getbbox())
    print(report['hue'])
(folder/'report.json').write_text(json.dumps(report,indent=2)+'\n')
