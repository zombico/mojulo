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
from replay import apply
cases={}
def ask(name,ref,game,opts,**extra):
    a=work(name,ref,game,ask=dict(opts,**extra))
    assert len(records[name][-1]['reply'].encode())<=opts['bytes']
    return a
with session():
    for task in ['dock','orchard','meter','press']:
        folder=here if task in ['meter','press'] else here.parent/'prime-13'
        fn=json.loads((folder/(task+'.json')).read_text())
        base=work(None,start=fn['start'],observe=fn['observe'])
        refs=[work(None,base['from'],set=edit)['from'] for edit in fn['edits']]
        cases[task]=refs,False,dict(need='difference' if task=='meter' else 'why',outputs=fn['outputs'],bytes=4000)
    for task in ['coast','rain']:
        recipe=json.loads((here.parent/'prime-10'/(task+'.json')).read_text())
        base=work(None,game=True,start=recipe)
        edits=([dict(move=dict(layer='light',by=[dx,0])) for dx in [380,120,300]] if task=='coast'
               else [dict(play=['W100','.'+str(t)]) for t in [60,5,100]])
        refs=[work(None,base['from'],True,**edit)['from'] for edit in edits]
        cases[task]=refs,True,dict(need='why',bytes=4000)
    saved=snapshot()
report={k:{} for k in cases}
last,anchors={},{}
for index in range(3):
    with session():
        for k,(refs,game,opts) in cases.items():
            ref=refs[index]
            original=ask(k+'Independent',ref,game,opts)
            prev,ticket=last.get(k,(None,None))
            manual=ask(k+'Rolling',ref,game,opts,**(dict(since=ticket) if ticket else dict(carry=True)))
            assert apply(prev,manual)==original
            last[k]=original,manual['ticket']
            if index==0:
                quoted=work(None,ref,game,ask=dict(opts,rounds=3,quote=True))
                assert quoted['form']=='quote' and 'anchor' not in quoted
                report[k].update(quote=quoted,turns=[])
                auto=ask(k+'Auto',ref,game,opts,rounds=3)
                assert ('anchor' in auto)==(quoted['policy']=='anchor')
                anchors[k]=original,auto.get('anchor')
                once=work(None,ref,game,ask=dict(opts,rounds=1))
                assert once==original
                if quoted['policy']=='anchor':
                    assert work(None,ref,game,ask=dict(opts,rounds=3,remaining=quoted['bytes']['opening']))==original
                    assert work(None,ref,game,ask=dict(opts,rounds=3,bytes=quoted['bytes']['opening']-1))==original
            else:
                _,anchor=anchors[k]
                auto=ask(k+'Auto',ref,game,opts,**(dict(against=anchor) if anchor else {}))
                assert 'anchor' not in auto and 'ticket' not in auto
            if auto['form']=='update':assert auto['basis']=='anchor'
            assert apply(anchors[k][0],auto)==original
            report[k]['turns'].append(dict(form=auto['form'],exact=True,
                 changes=auto.get('replace'),removed=auto.get('remove')))
        assert snapshot()==saved
with session():
    for k,(refs,game,opts) in cases.items():
        value,ticket=last[k]
        assert work(None,refs[-1],game,ask=opts)==value
        _,anchor=anchors[k]
        if anchor:
            # Recheck round three using only the first answer in a new process.
            q=dict(opts,against=anchor)
            assert apply(anchors[k][0],work(None,refs[-1],game,ask=q))==value
            reject(refs[-1],game,ask=dict(opts,against=ticket))
            reject(refs[-1],game,ask=dict(opts,since=anchor))
            reject(refs[-1],game,ask=dict(opts,against=anchor[:-2]+'!'))
        if not game:assert recover(None,refs[-1],'full')==invoke(None,recover(None,refs[-1],'recipe'))
    assert snapshot()==saved
(home/'fixed.json').write_text(compact(records))
(home/'proof.json').write_text(json.dumps(report,indent=2)+'\n')
for k,v in report.items():
    print(k,v['quote']['policy'],v['quote']['breakEven'],[r['form'] for r in v['turns']])
print('PASS: exact rolling and automatic evidence, restarts, budget limits and no mutations')
