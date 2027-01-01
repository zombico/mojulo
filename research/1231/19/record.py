"""Reduce independent browser observations. Never include local paths or live timings."""
import json,sys,hashlib,gzip
from pathlib import Path
here=Path(__file__).resolve().parent
root=Path(sys.argv[1])
def load(path):return json.loads((root/path).read_text())
def sha(x):return hashlib.sha256(x).hexdigest()
def fingerprint(x):return sha(json.dumps(x,sort_keys=True).encode())
prev=json.loads((here/'../18/results.json').read_text())
build=load('build/bake.json')
inventory=load('isolated/inventory.json')
frames=load('frames.json')
for key,file in zip(['control','gated','lean'],['Control','Orchard-Night','Orchard-Lite']):
    data=(root/('build/'+file+'.html')).read_bytes()
    assert sha(data)==build[key]['sha256'] and len(data)==build[key]['bytes']
    build[key]['gzip']=len(gzip.compress(data,mtime=0))
def coverage(prefix,title):
    # Only whole functions registered with no calls in every run. Union the
    # intervals so an unused nested function is not charged twice.
    sets=[]
    positive=set()
    for name in ('boundary','full','empty'):
        scripts=load(prefix+name+'.coverage')
        [shell]=[x for x in scripts if x['url'].startswith('file:')]
        cold=set()
        for f in shell['functions']:
            r=f['ranges'][0]
            item=(r['startOffset'],r['endOffset'],f['functionName'])
            (positive if r['count'] else cold).add(item)
        sets.append(cold)
    common=set.intersection(*sets)
    spans=[]
    for a,b,n in sorted(common):
        if any(a<=x and y<=b for x,y,_ in positive):continue
        if spans and spans[-1][1]>=b:continue
        assert not spans or spans[-1][1]<=a
        spans.append((a,b,n))
    text=(root/'build'/(title+'.html')).read_text().split('<script>')[1].split('</script>')[0]
    raw=text.encode('utf-16-le')
    assert len(raw)==2*shell['functions'][0]['ranges'][0]['endOffset']
    examples=sorted([(b-a,n) for a,b,n in spans if n],reverse=True)[:8]
    level=next(s for s in load(prefix+'visible-level.coverage') if s['url'].startswith('blob:'))
    live={f['functionName'] for f in level['functions'] if f['ranges'][0]['count']}
    assert {'walk','follow'}<=live
    return dict(uninvokedSpans=len(spans),sourceBytes=sum(len(raw[a*2:b*2].decode('utf-16-le').encode()) for a,b,n in spans),
                examplesUTF16=examples,levelObserved=['walk','follow'])
observed={'gated':coverage('','Orchard-Night'),'lean':coverage('lean-','Orchard-Lite')}
runs={}
for name in ('optional','harvest','empty','boundary','visible','repeat','exact','full',
             'lean-empty','lean-boundary','lean-visible','lean-exact','lean-full'):
    src=load(name+'.json')
    assert not src['errors'] and not src['external']
    key='lean' if name.startswith('lean-') else 'control' if name in ('optional','harvest') else 'gated'
    receipt,save,reopen=src['receipt'],src['save'],src['reopen']
    trace=src['trace']
    if key=='control':
        old=prev['skip' if name=='optional' else 'play']
        assert old['receipt']==receipt
        assert [{k:v for k,v in x.items() if k in ('n','pos','distance')} for x in trace]==old['trace']
    if receipt:
        [state]=save
        assert state['revision']==build[key]['revision'] and state['runLog']==[receipt]
        assert state['storeState']['campaign']['completed'][receipt['levelRef']]=='success'
        assert 'CLEARED' in src['text']
        count=state['storeState']['bag']['items'].get('apple',0)
        assert receipt['events']==[dict(type='grant',slice='bag',item='apple',count=1)]*count
    else:
        assert not save and 'CLEARED' not in src['text']
        count=None
    if reopen:
        assert reopen['same'] and ('cleared' in reopen['title'])==bool(receipt)
    runs[name]=dict(build=key,steps=[x['n'] for x in trace],targets=[x['target'] for x in trace],
                    trace=fingerprint(trace),receipt=fingerprint(receipt) if receipt else None,
                    held=[x['observed'] for x in trace if x['target']==4 and 'observed' in x],
                    awarded=count,reloaded=bool(reopen),restart=reopen.get('newRun') if reopen else None,
                    external=len(src['external']),errors=len(src['errors']))
evidence=dict(freeze=load("freeze.json"),build=build,inventory=inventory,observed=observed,runs=runs,frames=frames,
              example=load('lean-visible.json')['trace'])
(root/'results.json').write_text(json.dumps(evidence,indent=2,ensure_ascii=False)+'\n')
print(observed)
