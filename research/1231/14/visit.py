"""Scripted six-call visits. Run on a disposable copy of the 09 workshop."""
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
ref='workshop'
params=dict(ref=ref,recipeRef='sk_9jqmxmp62e',region='Quay')
call(op='create',ref=ref,template='harbour')
first=call(op='previewRecipe',**params)
assert first['status']=='unbound' or first['status']=='replacement'
press=lambda r:next(o for o in r['review']['objects'] if o['kind']=='press')
assert press(first)['wallMm']==-225
call('update_sketch',ref=params['recipeRef'],patch=[dict(op='set',path='/props/1/at/0',value=5.08)])
second=call(op='previewRecipe',**params)
assert press(second)['wallMm']==175 and first['pin']['digest']!=second['pin']['digest']
assert first['tick']==second['tick'] and first['revision']==second['revision']
digest=second['pin']['digest']
adopted=call(op='bindRecipe',**params,digest=digest,tick=second['tick'],revision=second['revision'])
last=call(op='inspect',ref=ref)
assert last['state']['tick']==first['tick'] and last['state']['gas']==24
assert last['definition']['recipes']['Quay']==second['pin']
assert last['revision']==first['revision']+1
for i in [2,4]:
    trace=json.loads((log/f'trace-{i}.json').read_text())
    assert trace['runtime/world/stage-checks.mjs']['assessRoom']==1
    assert not any(trace.get('runtime/world/stage-node.mjs',{}).get(n) for n in ['compile','prepareStage','prepareStages'])
    assert not trace.get('core/lib/graph/scene/scene-three.js',{}).get('emitThreeWorld')
print('PASS',slot,digest,last['state']['gas'])
