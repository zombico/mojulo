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
belt=dict(model=dict(initial=dict(supply=4,belt=0,packed=0,scan=True,waste=0,other=5),
    next=dict(belt=['if','scan','supply',0],packed=['+','packed','belt'],waste=['+','waste','other']),steps=8,every=4))
idle=copy.deepcopy(belt)
idle['model']['initial']['scan']=False
cases={'queue':(['waiting','done','expense'],{'capacity':6},[1,1,None]),
       'switch':(['lit','energy','standby'],{'enabled':True},[2,3,None]),
       'belt':(['packed'],{'supply':5},[2]),'idle':(['packed'],{'supply':5},[None])}
fixtures={'belt':belt,'idle':idle}
pairs={}
report={}
with session():
    for name,(watch,edit,first) in cases.items():
        src=fixtures[name] if name in fixtures else json.loads((here/(name+'.json')).read_text())
        dest=copy.deepcopy(src)
        dest['model']['initial'].update(edit)
        a=invoke(name+'A',src)
        b=work(name+'B',start=src,observe=watch)
        pairs[name]=src,dest,a,b['from']
    games={n:work(None,game=True,start=json.loads((here.parent/'prime-10'/(n+'.json')).read_text()))['from'] for n in ['rain','coast']}
with session():
    old=snapshot()
    for name,(watch,edit,first) in cases.items():
        ref=pairs[name][-1]
        options=work(None,ref,read='changes')['changes']['set']['oneOf']
        preview=work(name+'Preview',ref,preview=dict(set=edit))['preview']
        report[name]=dict(allowed=options,preview=preview)
    for game,key,val,path in [('rain','play',['W100','.26'],'journey.checkpoint.inputs'),
            ('rain','season','winter','journey.season'),('coast','move',dict(layer='light',by=[380,0]),None)]:
        ref=games[game]
        assert key in work(None,ref,True,read='changes')['changes']
        p=work(None,ref,True,preview={key:val})['preview']
        assert (p['writes']==path if path else p['writes'].endswith('.offset')),p
        report[key]=p
    ref=pairs['belt'][-1]
    for bad in [dict(other=7),dict(packed=9),dict(supply=True),dict(supply=5,scan=False)]:
        reject(ref,set=bad)
    reject(ref,True,read='changes')
    reject(games['rain'],read='changes')
    reject(ref,preview=dict(set=dict(supply=5)),set=dict(supply=5))
    assert old==snapshot()
    assert work(None,start=belt,observe=['waste'])['adjustable']=={'other':5}
    locked=copy.deepcopy(belt)
    locked['model']['next']['supply']='supply'
    assert work(None,start=locked,observe=['packed'])['adjustable']=={'scan':True}
    for name,(watch,edit,first) in cases.items():
        src,dest,a,ref=pairs[name]
        c=invoke(name+'A',dest)
        d=work(name+'B',ref,set=edit)
        e=d['evidence']
        assert e.pop('parent')==ref and ref!=d['from']
        assert e['checkedSteps']==src['model']['steps']+1
        assert [(e['effects'][k]['first'] or {}).get('step') for k in watch]==first
        for k in watch:
            f=e['effects'][k]
            assert f['earliest']==report[name]['preview']['earliestPossible'][k]
            assert f['before']==a['trace'][-1]['state'][k] and f['after']==c['trace'][-1]['state'][k]
        report[name]['evidence']=e
        pairs[name]=src,dest,a,ref,c,d['from']
with session():
    for n,(src,dest,a,ref,c,new) in pairs.items():
        receipt=work(None,new)
        assert receipt['evidence']['parent']==ref
        assert {**receipt['evidence'],'parent':None}==dict(report[n]['evidence'],parent=None)
        options=work(None,new,read='changes')
        assert 'changes' in options and 'evidence' not in options
        for handle,recipe,result in [(ref,src,a),(new,dest,c)]:
            assert recover(n+'Full',handle,'full')==result
            assert recover(n+'Recipe',handle,'recipe')==recipe
    # Post-visit diagnostic. Change only sampling, keeping the same transition and horizon.
    for every in [8,2,1]:
        src=copy.deepcopy(belt)
        src['model']['every']=every
        dest=copy.deepcopy(src)
        dest['model']['initial']['supply']=5
        label='every'+str(every)
        invoke(label+'A',src)
        invoke(label+'A',dest)
        base=work(label+'B',start=src,observe=['packed'])
        rev=work(label+'B',base['from'],set={'supply':5})
        assert rev['evidence']['effects']==report['belt']['evidence']['effects']
(home/'fixed.json').write_text(compact(records))
(home/'proof.json').write_text(json.dumps(report,indent=2)+'\n')
print('PASS: packed previews, rejection, revision, restart and lossless recovery')
