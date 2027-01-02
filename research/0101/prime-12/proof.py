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
def invoke(group,q,game=False):
    pack,tool=('pack_game','design_game') if game else ('pack_plan','run_experiment_sweep')
    args=dict(tool=tool,args=q)
    r=studio.call(pack,**args)
    if group:records.setdefault(group,[]).append(dict(request=compact([pack,args]),reply=r))
    return json.loads(r)
def work(group,ref=None,game=False,**fields):
    if ref:fields['from']=ref
    return invoke(group,dict(work=fields),game)
def recover(group,ref,mode):
    parts=[]
    q={'work':{'from':ref,'read':mode}}
    while q:
        p=invoke(group,q)
        assert p['offset']==len(''.join(parts))
        parts.append(p['json'])
        q=p['next']
    return json.loads(''.join(parts))
def snapshot():
    return {str(p):digest(p) for folder in ['art','work-v1'] for p in (home/folder).rglob('*') if p.is_file()}
def reject(*args,**fields):
    try:r=work(None,*args,**fields)
    except RuntimeError:return
    assert r.get('ok') is False,r
report={}
def ask(group,ref,need,cap,outputs=None,game=False):
    query=dict(need=need,bytes=cap)
    if outputs:query['outputs']=outputs
    parts=[]
    while True:
        r=work(group,ref,game,ask=query)
        size=len(records[group][-1]['reply'].encode())
        assert size<=cap,(group,size)
        if r['form']!='page':
            assert not parts
            break
        assert r['offset']==len(''.join(parts))
        parts.append(r['json'])
        if r['nextOffset'] is None:
            r=json.loads(''.join(parts))
            break
        query['offset']=r['nextOffset']
    rows=records[group]
    report[group]=dict(form=r['form'],pages=len(rows),budget=cap,largest=max(len(x['reply'].encode()) for x in rows))
    return r
def revision(src):
    a=work(None,start=src['start'],observe=src['observe'])
    b=work(None,a['from'],set=src['edit'])
    return a,b
def small(steps,every):
    keys=['v'+str(n) for n in range(10)]
    model=dict(initial=dict.fromkeys(keys,0),next=dict.fromkeys(keys[1:],'v0'),steps=steps,every=every)
    return dict(start=dict(model=model),observe=keys,edit=dict(v0=1))
def result(ref,game):
    parts=[]
    q={'work':dict(read='full',**{'from':ref})}
    while q:
        r=invoke(None,q,game)
        parts.append(r['json'])
        q=r['next']
    return json.loads(''.join(parts))
fixtures={key:json.loads((here/(key+'.json')).read_text()) for key in ['dock','orchard']}
with session():
    data={key:revision(src) for key,src in fixtures.items()}
    spans=[(1,1),(2,1),(4,1),(12,1),(12,12)]
    dense={(s,e):revision(small(s,e)) for s,e in spans}
    games={}
    for n,edit in [('coast',dict(move=dict(layer='light',by=[380,0]))),('rain',dict(play=['W100','.60']))]:
        recipe=json.loads((here.parent/'prime-10'/(n+'.json')).read_text())
        source=work(None,game=True,start=recipe)
        games[n]=work(None,source['from'],True,**edit)
with session():
    old=snapshot()
    for key,outputs,need,cap in [('dock',['shipped','overhead'],'difference',1600),
                               ('orchard',['watered','fruit','rent'],'why',2400)]:
        source,b=data[key]
        ref=b['from']
        receipt=work(key+'Receipt',ref)
        assert receipt==b
        r=ask(key,ref,need,cap,outputs)
        assert r['effects']=={name:b['evidence']['effects'][name] for name in outputs}
        assert r['parent']==source['from'] and r['checkedSteps']==b['steps']+1
        if key=='dock':
            assert r['effects']['shipped']==dict(earliest=3,first=dict(step=3,before=3,after=5),before=114,after=190)
            assert r['effects']['overhead']['first'] is None
        else:
            assert r['effects']['fruit']['first']['step']==3 and r['effects']['fruit']['after']==66
            assert set(r['rules']['next'])=={'watered','pump','fruit','rent'}
            assert all(fixtures[key]['start']['model']['next'][k]==v for k,v in r['rules']['next'].items())
        report[key]['answer']={k:v for k,v in r.items() if k!='parent'}
        assert ask(key+'Paged',ref,need,512,outputs)==r
        full=result(ref,False)
        assert ask(key+'Full',ref,'full',1024)['result']==full
        assert ask(key+'Final',ref,'final',512,outputs)['values']=={k:full['trace'][-1]['state'][k] for k in outputs}
        reject(source['from'],ask=dict(need='difference'))
        reject(ref,ask=dict(need='full',bytes=511))
        reject(ref,ask=dict(need='why',outputs=['unknown']))
        reject(ref,ask=dict(need='why'),set=fixtures[key]['edit'])
    for (steps,every),(src,b) in dense.items():
        label=f'steps{steps}every{every}'
        r=ask(label,b['from'],'difference',11000)
        a0,a1=[result(t['from'],False) for t in (src,b)]
        ev=b['evidence']
        pair=dict(ok=True,form='traces',parent=src['from'],changed=ev['changed'],before=a0,after=a1)
        change=dict(ok=True,parent=src['from'],previous=dict(v0=0),changed=ev['changed'],steps=steps,
                    every=every,checkedSteps=steps+1,form='difference',effects=ev['effects'])
        price=lambda x:len(json.dumps(x,indent=2,ensure_ascii=False).encode())
        eligible=len(a0['trace'])==steps+1
        report[label].update(traces=price(pair),measured=price(change),dense=eligible)
        assert r==(pair if eligible and price(pair)<price(change) else change)
    for name,b in games.items():
        ref=b['from']
        receipt=work(name+'Receipt',ref,True)
        assert receipt==b
        for need in ['difference','why']:
            r=ask(name+need,ref,need,800,game=True)
            assert r['evidence']==b['evidence']
        if name=='coast':
            assert r['evidence']['changedPixels']==3900 and r['evidence']['outsideCrops']==0
        else:
            assert r['evidence']['firstLoss']['tick']==429
        assert ask(name+'Full',ref,'full',2048,game=True)['result']==result(ref,True)
        assert ask(name+'Final',ref,'final',1024,game=True)['path']==b['path']
    assert old==snapshot()
(home/'fixed.json').write_text(compact(records))
(home/'proof.json').write_text(json.dumps(report,indent=2)+'\n')
print('PASS: packed measurements, boundaries, owner evidence and complete recovery')
