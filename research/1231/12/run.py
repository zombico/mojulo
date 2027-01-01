"""Repeat the six-call exercise on a private 11 seed. No model calls or host writes."""
import json, sys, shutil, subprocess
from pathlib import Path

work=Path.cwd()
slot=int(sys.argv[1])
cli=slot%2
log=work/'logs'/str(slot)
home=work/'homes'/str(slot)
assert not home.exists()
shutil.copytree(work/'seed',home/'state')
runner=[sys.executable,str(work/'go.py'),str(slot)]
subprocess.run(runner,check=True,stdout=subprocess.DEVNULL)
requests=[]
def call(tool='prime_world',**args):
    n=len(requests)+1
    request=['mojulo','call',tool,'--json',json.dumps(args)] if cli else [
        'call',('pack_game' if tool=='prime_world' else 'pack_diagram'),json.dumps(dict(tool=tool,args=args))]
    requests.append(request)
    res=subprocess.run([*runner,*request],stdout=subprocess.PIPE,text=True,check=True)
    raw=(log/f'reply-{n}').read_text()
    print(n,args.get('op',tool),len(raw),raw[:98],flush=True)
    assert json.loads((log/'calls.json').read_text())[-1]['exit']==0,raw[:500]
    try:return json.JSONDecoder().raw_decode(raw.strip()[:12000])[0]
    except ValueError:raise RuntimeError(raw[:500])
cat=call(op='faculties',id='prime_world')
assert 'witness' in cat['entry']['operations']
available=call(op='list')
assert available['refs'].count('journey')==1
ref=dict(ref='journey',recipeRef=json.loads((work/'check/source-7.json').read_text())['ref'])
first=call(op='previewRefresh',**ref)
field=next(f for f in first['fields'] if f['path'].endswith('/pickups/2/at/0'))
assert field['value']==28.358
call('update_sketch',ref=ref['recipeRef'],patch=[dict(op='set',path=field['path'],value=21)])
review=call(op='witness',**ref)
assert review['landingDifferenceObserved']
assert [(p['before'].get('collected'),p['after'].get('collected')) for p in review['probes']]==[(True,False),(False,True)]
result=call(op='refresh',compact=True,**ref,**{k:review[k] for k in ['tick','revision','digest']})
assert result['committed'] and result['motionUnchanged'] and result['stateDigest']==review['proposedState']
assert result['progress']['gas']==10
print('PASS',slot,result['stateDigest'])
