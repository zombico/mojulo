"""Combine the baseline census, traces, isolated studies and test receipts."""
from pathlib import Path
import sys, json, csv, base64, collections
here=Path(__file__).resolve().parent
work=Path(sys.argv[1]).resolve()
def read(path):return json.loads((work/path).read_text())
def table(name):
    with (here/(name+'.tsv')).open() as f:return list(csv.DictReader(f,delimiter='\t'))
def store(name,body):(work/name).write_text(json.dumps(body,indent=2,ensure_ascii=False)+'\n')
d=read('inventory.json')
assert d['revision']=='5521a1232536ff4f71ba1efcc1d169de8e98b739'
paths={e['path'] for e in d['entries']}
for i,(a,r) in enumerate(zip(d['areas'],table('routes'),strict=True)):
    assert int(r['id'])==i
    a.update(r)
d['recovery']=table('recovery')
for r in d['recovery']:assert set(r['implementation'].split())<=paths
d['cast']=read('cast.json')
pin=read('pin.json')
assert pin['stage']['saved'] and not pin['stage']['frame'] and pin['greybox']['frame']
draw=read('trace/draw.log')
assert draw==dict(views=['initiate','preserve','view'],change='uniform',geometryBytes=0,active=True)
gpu={k:read('gpu/'+k+'.json') for k in ('native','gpu','negative','models','scenes')}
assert len(gpu['gpu'])==7 and all(x['diff']==0 and all(x['bits']) and all(x['gpu'].values()) for x in gpu['gpu'])
assert gpu['native']['learned']==['signals'] and gpu['native']['restored'].startswith('TURN 1 ')
assert [x['valid'] for x in gpu['negative']]==[False,True] and all(x['changed']==0 for x in gpu['negative'])
transfer=gpu['scenes']+gpu['models']
assert len(transfer)==12 and all(x['exact'] and x['mismatches']==0 for x in transfer)
def log(name):return (work/'logs'/(name+'.log')).read_text()
assert 'PASS Kurotani ward offline build' in log('d')
assert 'eight independent comparison round trips passed' in log('d1')
assert 'assert(err<.001)' in log('c17')
results=read('logs/suites/results.json')
d['checks']=[]
def check(name,result,note,*links):
    assert set(links)<=paths
    d['checks'].append(dict(name=name,result=result,note=note,paths=links))
for file,result in sorted(results.items()):
    note='Node 24 · direct suite'
    if result=='pass':
        evidence=log('suites/'+file[:-4].replace('/','-'))
        line=next((x.strip() for x in evidence.splitlines() if x.startswith('PASS ')),None)
        if line:note+=' · '+line[:205]
    check(file,result,note,file)
for file,title in [('1228d','Kurotani, game studio and research checks'),('1228d1','D1 science inventory and eight comparison round trips')]:
    check(title,'pass','Replayed in a disposable copy. Includes some checks of historical data.','research/'+file+'/verify.mjs')
check('Package separation','pass','Core alone correctly reported a missing runtime. The paired worker reported ready.','research/1228e/census/scan.mjs')
check('Stage to resident camera','Open',pin['stage']['reason'],'world/turn.mjs','world/sky.mjs','world/render/view.mjs')
check('WebGPU crossing','pass','Seven full reference comparisons and one saved turn in an offline software browser.','research/pcb-manifestation-01/verify.cjs')
check('WebGPU shader transfer','pass','Twelve controlled reference comparisons. Separate from the ordinary tool path.','research/pcb-manifestation-01/transfer.cjs')
check('C17 standalone build','pass','Repacked from the supplied compiled actors. The resulting HTML matches the archived file byte for byte.')
check('C17 hand translation','Failed','The original suite stopped on Ira. The isolated comparison reproduced the failure on both actors. Later C17 checks are not credited.')
check('Native client installation','Open','A local host and a registry profile cannot confirm selection in live Claude or ChatGPT clients.')
tools=d['registry']['tools']
facets=d['registry']['facets']
summary=dict(revision=d['revision'],tree=d['tree'],versions=d['versions'],files=len(paths),groups=len(d['groups']),
    connections=sum(len(e['readers']) for e in d['entries']),unresolved=len(d['unresolved']),shippedImports=d['packGaps'],
    assets={k:len(d[k]) for k in ['coreFiles','worldFiles','browser']},tools=len(tools),declarations=sum(len(t['sources']) for t in tools),
    profile=len(d['registry']['plugin']['flat']),facets=dict(collections.Counter(f['status'] for f in facets)),
    sourceValues=sum('source' in f for f in facets),sourceFiles=len(set(f['source'] for f in facets if 'source' in f)),
    stage=pin,draw=draw,calls=d['observed'],gpu=gpu,cast=d['cast'],suites=results)
store('receipt.json',summary)
store('checks.json',d['checks'])
def dump(file,fields,rows):
    with (work/file).open('w',newline='') as f:
        w=csv.writer(f);w.writerow(fields)
        for row in rows:w.writerow([' | '.join(map(str,x)) if isinstance(x,list) else x for x in row])
dump('files.csv',['path','blob','group','targets','readers','traces'],([e[k] for k in ['path','blob','group','targets','readers','traces']] for e in d['entries']))
dump('tools.csv',['tool','group','source','plugin','description'],([t['name'],t['home'],t['sources'],t['plugin'],t['line']] for t in tools))
dump('cosmos.csv',['facet','setting','value','status','implementation','note'],([f.get(k) for k in ['facet','setting','value','status','lowers','note']] for f in facets))
d['images']=['data:image/png;base64,'+base64.b64encode((work/'gpu'/f'{k}.png').read_bytes()).decode() for k in ('before','after')]
payload=json.dumps(d,separators=(',',':'),ensure_ascii=False).replace('<','\\u003c')
(work/'1231-02-Inventory.html').write_text((here/'view.html').read_text().replace('DATA_JSON',payload))
print('Report written',len(results),collections.Counter(results.values()))
