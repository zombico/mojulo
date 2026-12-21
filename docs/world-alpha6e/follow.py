"""Post-test safety checks and a conditional appeal to the old 6D light reader."""
from audit import L,read,evidence,patch,features,units,src
import json
from pathlib import Path
import numpy as np
def bind(spec):
    # Route by projected coverage. Multiple findings may share one read.
    a,b,c,d=spec['region']
    def overlap(box):
        x,y,r,s=box
        return max(0,min(c,r)-max(a,x))*max(0,min(d,s)-max(b,y))/((c-a)*(d-b))
    notes=json.loads((src.parent/'world-alpha6d/findings.json').read_text())
    return [n['id'] for n in notes if overlap(n['region'])>=.7]
audit=json.loads(Path('audit.json').read_text())
audit['bindings']=[bind(s) for s in L.SPECS]
rows=audit['rows']
ref=read('reference.png')
for key in ['exposure','unlit','turn']:
    a=read(key+'.png')
    v=L.measure(a)
    e=abs(a.astype(float)-ref)
    rows[key]=dict(values=[v[s['id']] for s in L.SPECS],area=[float(patch(e,s['region']).mean()) for s in L.SPECS],
        mae=float(e.mean()),evidence=evidence(a,v),old=[features(patch(a,s['region']).astype('float32'),units) for s in L.SPECS])
def valid(a,e,registered):
    if not registered:return [False]*3
    # Minimal support checks only. Contrast does not establish that a rail exists.
    return [bool(np.std(patch(a,L.SPECS[0]['region']))>2),bool(np.std(patch(a,L.SPECS[1]['region']))>2),len(e[2])>=3]
blank=np.zeros_like(ref)
assert valid(blank,evidence(blank,L.measure(blank)),True)==[False]*3
for key,row in rows.items():
    row['valid']=valid(read(key+'.png'),row['evidence'],key not in ['shift','turn'])
assert not rows['unlit']['valid'][2]
assert all(all(rows[k]['valid']) for k in rows if k not in ['shift','turn','unlit'])
# When two treatments have nearly the same footprint, check peak light before inferring a cause.
a,b=rows['poolLarge'],rows['exposure']
diff=abs(a['values'][1]-b['values'][1])/max(a['values'][1],b['values'][1])
if diff<.01:
    audit['appeal']={'relativeDifference':diff,'looker':'light','peak':{k:rows[k]['old'][1]['light'] for k in ['reference','base','poolLarge','exposure']}}
audit['decision']=json.loads(Path('decision.json').read_text())
audit['walks']=json.loads(Path('walks.json').read_text())
assert sum(w['rays'] for w in audit['walks'])==2230 and all(not (w['steps'] or w['holes'] or w['failures']) for w in audit['walks'])
assert np.array_equal(read('trial.png'),read('poolLarge.png'))
print(audit['bindings'],audit.get('appeal'))
Path('record.json').write_text(json.dumps(audit,separators=(',',':')))
for row in rows.values():del row['evidence']
Path('results.json').write_text(json.dumps(audit,indent=1))
