import base64,io,hashlib,json,sys
from pathlib import Path
import numpy as np
from PIL import Image
from engine import step
from probes import probe

src=Path(__file__).resolve().parent
def read(name):return json.loads((src/name).read_text())
def source(path):
    d=json.JSONDecoder().raw_decode(Path(path).read_text().split('const data=')[1])[0]
    if 'rows' not in d:
        d['rows']={int(k):{'keys':v} for k,v in d['frames'].items()}
    return d

def images(d,n):
    result={}
    for i,k in enumerate(d['rows'][n]['keys']):
        b=base64.b64decode(d['pool'][k].split(',')[1])
        with Image.open(io.BytesIO(b)) as im:
            a=np.asarray(im.convert('RGB'))
            assert a.shape==(540,960,3)
            result[['market','span','cut'][i//3]+str(i%3)]=a
    return result

def measure(rules,ref,now,missing):
    values={}
    for r in rules:
        keys=r['scope']
        if any(k[:-1] in missing for k in keys):continue
        values[r['id']]=float(probe(r['id'],{k:ref[k] for k in keys},{k:now[k] for k in keys}))
    return values

def replay(rules,measurements,policy='explicit',prior=None):
    rows=[]
    for t,(_,intent,_,_) in enumerate(read('timeline.json')):
        if prior and t<=prior['tick']:continue
        prior=step(prior or {},rules,t,intent,measurements[t],policy)
        rows.append(prior)
    return rows

def stats(rows,rules,values):
    censored=stale=retired=confirmed=opens=0
    for i,row in enumerate(rows):
        for r in rules:
            k=r['id']
            duty=row['duties'][k]
            if duty['status']=='expired':continue
            if k not in values[i]:
                censored+=1
                stale+=int(duty['status']!='unknown')
                if i and rows[i-1]['duties'][k]['episode'] and not duty['episode']:retired+=1
                if duty['status']=='clear':confirmed+=1
        opens+=sum(e=='opened' for _,e in row['events'])
    return dict(missing=censored,unmarked=stale,unsupportedClearStates=confirmed,
                unsupportedReleases=retired,episodes=opens)

def run(path):
    data=source(path)
    ref=images(data,0)
    rules=read('concerns.json')
    values=[measure(rules,ref,images(data,n),off) for n,_,off,_ in read('timeline.json')]
    assert all(values[0][r['id']]<=r['release'] for r in rules)
    result=dict(values=values,stats={},record={})
    for policy in ('optimistic','hold','explicit'):
        rows=replay(rules,values,policy)
        result['stats'][policy]=stats(rows,rules,values)
        result['record'][policy]=rows
    rows=result['record']['explicit']
    checkpoint=json.loads(json.dumps(rows[14]))
    assert replay(rules,values,prior=checkpoint)==rows[15:]
    for name,obj in [('checkpoint',checkpoint),('results',result)]:
        Path(name+'.json').write_text(json.dumps(obj,indent=1,allow_nan=False)+'\n')
    print(result['stats'])
    for row in rows:print(row['tick'],row['queue'],row['events'])
if __name__=='__main__':run(sys.argv[1])
