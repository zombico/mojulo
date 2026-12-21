"""Check the incoming director's forecasts without supplying the runtime to them."""
from run import read,step,source,images,Path,json,sys,probe
import numpy as np
def grade():
    rules=read('concerns.json')
    checkpoint=read('checkpoint.json')
    answers=read('handoff.json')
    checks={}
    for name in ('absent','healthy','change','collision'):
        vals={} if name in ('absent','change') else {r['id']:r['open'] if name=='collision' else 0 for r in rules}
        state=step(checkpoint,rules,15,'dread' if name=='change' else 'relief',vals)
        truth=dict(status={k:v['status'] for k,v in state['duties'].items()},
            preserved=sorted(k for k,v in state['duties'].items() if v['episode'] and v['episode']==checkpoint['duties'][k]['episode']),
            queue=state['queue'],needs_direction=state['needs_direction'])
        a=answers[name]
        a['preserved']=sorted(a['preserved'])
        checks[name]={k:a.get(k)==v for k,v in truth.items()}
    return checks
def fork(data):
    r=read('amendment.json')
    if 'probe_id' in r:
        evaluate=probe
    else:
        from amendment import probe as evaluate
    rules=read('concerns.json')+[r]
    state=read('checkpoint.json')
    record=json.loads(Path('results.json').read_text())
    ref=images(data,0)
    result={}
    for t,(n,intent,missing,_) in enumerate(read('timeline.json')):
        if t<=14:continue
        now=images(data,n)
        vals=record['values'][t].copy()
        if all(k[:-1] not in missing for k in r['scope']):
            vals[r['id']]=float(evaluate(r.get('probe_id',r['id']),*[{k:a[k] for k in r['scope']} for a in (ref,now)]))
        state=step(state,rules,t,intent,vals)
        for k,v in record['record']['explicit'][t]['duties'].items():
            assert state['duties'][k]==v
        result[t]=state['duties'][r['id']]
    return result
if __name__=='__main__':
    report=dict(handoff=grade(),fork=fork(source(sys.argv[1])))
    print(report)
    Path('transfer.json').write_text(json.dumps(report,indent=1)+'\n')
