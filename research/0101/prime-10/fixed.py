"""Paired requests through packed MCP. Independent process for every phase."""
import json,os,sys,subprocess,hashlib,copy
from contextlib import contextmanager
from pathlib import Path
here=Path(__file__).resolve().parent
sys.path.insert(0,str(here.parent/'prime'))
import check as studio
kit,home=[Path(s).resolve() for s in sys.argv[1:3]]
home.mkdir(parents=True)
env={k:v for k,v in os.environ.items() if not k.startswith('MOJULO_')}
env.update(HOME=str(home),MOJULO_HOME=str(home),MOJULO_PACKS='creative',MOJULO_OUTCOMES_DIR=str(home/'art'),
           SQLITE_PATH=':memory:',MOJULO_TOOL_PACKS='on',MOJULO_KEPT='off',MOJULO_SEMANTIC_INDEX_DISABLED='1',MOJULO_UI_NO_FETCH='1')
def compact(v):return json.dumps(v,separators=(',',':'),ensure_ascii=False)
def digest(path):return hashlib.sha256(Path(path).read_bytes()).hexdigest()
records={}
@contextmanager
def session():
    with subprocess.Popen(['node',kit/'scripts/mcp-stdio.mjs'],cwd=home,env=env,bufsize=0,stdin=subprocess.PIPE,stdout=subprocess.PIPE) as studio.proc:
        try:
            studio.rpc('initialize',dict(protocolVersion='2025-03-26',capabilities={},clientInfo=dict(name='work-check',version='1')))
            studio.rpc('notifications/initialized',{})
            yield
        finally:studio.proc.terminate()
def run(group,q):
    call=dict(tool='design_game',args=q)
    r=studio.call('pack_game',**call)
    records.setdefault(group,[]).append(dict(request=compact(['pack_game',call]),reply=r))
    v=json.loads(r)
    assert v['ok']
    return v
def local(group,**kw):return run(group,dict(work=kw))
def recover(group,r,mode='full'):
    parts=[]
    q={'from':r['from'],'read':mode}
    while q:
        c=dict(tool='design_game',args=dict(work=q))
        text=studio.call('pack_game',**c)
        assert len(text)<12000
        records.setdefault(group,[]).append(dict(request=compact(['pack_game',c]),reply=text))
        p=json.loads(text)
        parts.append(p['json'])
        q=(p['next'] or {}).get('work')
    return json.loads(''.join(parts))
def same(a,b):
    assert a['path']==b['path']
    assert a['recipe']==json.loads(Path(b['recipeFile']).read_text())
coast,rain=[json.loads((here/(k+'.json')).read_text()) for k in ['coast','rain']]
with session():
    originals={}
    for name,q in [('coast',coast),('rain',rain)]:
        a=run(name+'-startA',q)
        b=local(name+'-startB',start=q)
        same(a,b)
        originals[name]=b,digest(b['path'])
with session():
    paint=copy.deepcopy(coast)
    parts=paint['rehearse']['painting']['layers']
    next(l for l in parts if l['id']=='light')['offset']=[380,0]
    pa=run('coastA',paint)
    pb=local('coastB',**{'from':originals['coast'][0]['from']},move=dict(layer='light',by=[380,0]))
    same(pa,pb)
    assert digest(pb['path'])=='ea59e99523fb575ad89f245003d78c170c28dd6b8391eddd7c5f1326a244d476'
    assert pb['evidence']['changedPixels']==3900 and pb['evidence']['outsideCrops']==0
    fresh=originals['rain'][0]
    winter=copy.deepcopy(rain)
    winter['journey']['season']='winter'
    wa=run('rainA',winter)
    wb=local('rainB',**{'from':fresh['from']},season='winter')
    same(wa,wb)
    assert wb['evidence']['recordingUnchanged'] and wb['state']==fresh['state']
    for q,base in [(rain,fresh),(winter,wb)]:
        controls=['W100','.60']
        before=run('rainA',dict(journey=dict(**q['journey'],play=controls)))
        after=local('rainB',**{'from':base['from']},play=controls)
        same(before,after)
        assert after['state']==before['state'] and after['state']['hp']==58
        assert after['evidence']['losses']==1 and after['evidence']['firstLoss']['tick']==429
    extra=local('two-hits',**{'from':fresh['from']},play=['W100','.100'])
    assert extra['evidence']['losses']==2 and extra['state']['hp']==56
    assert extra['evidence']['firstLoss']['after']==58
with session():
    for name,full,short in [('coast',pa,pb),('rain',wa,wb)]:
        assert full==recover(name+'-full',short)
        assert full['recipe']==recover(name+'-recipe',short,'recipe')
        original,expected=originals[name]
        assert digest(original['path'])==expected
        assert local(name+'-inspect',**{'from':original['from']})==original
    for name,base in [('coast',pa),('rain',wa),('played',before)]:
        old=Path(base['path'])
        times={p:p.stat().st_mtime_ns for p in old.parent.iterdir()}
        adopted=local(name+'-adopt',adopt=old.parent.name)
        assert adopted['path']==str(old)
        assert all(p.stat().st_mtime_ns==stamp for p,stamp in times.items())
        assert recover(name+'-adopt-full',adopted)==base
    for q in [{'from':fresh['from'],'season':'winter','play':['W20']},{'from':wb['from'],'world':{'power':'edge'}},
              {'from':fresh['from'],'move':{'layer':'light','by':[1,0]}},{'from':'../coast'}]:
        try:studio.call('pack_game',tool='design_game',args={'work':q})
        except RuntimeError:continue
        raise AssertionError(q)
(home/'fixed.json').write_text(compact(records))
for name,rows in records.items():print(name,len(rows),sum(len(r['reply'].encode()) for r in rows))
