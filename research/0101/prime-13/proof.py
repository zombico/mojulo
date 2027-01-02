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
    for task in ['dock','orchard']:
        fn=json.loads((here/(task+'.json')).read_text())
        base=work(None,start=fn['start'],observe=fn['observe'])
        refs=[work(None,base['from'],set=edit)['from'] for edit in fn['edits']]
        cases[task]=refs,False,dict(need='why',outputs=fn['outputs'],bytes=4000)
    for task in ['coast','rain']:
        recipe=json.loads((here.parent/'prime-10'/(task+'.json')).read_text())
        base=work(None,game=True,start=recipe)
        edits=([dict(move=dict(layer='light',by=[dx,0])) for dx in [380,120,300]] if task=='coast'
               else [dict(play=['W100','.'+str(t)]) for t in [60,5,100]])
        refs=[work(None,base['from'],True,**edit)['from'] for edit in edits]
        cases[task]=refs,True,dict(need='why',bytes=4000)
    saved=snapshot()
report={k:[] for k in cases}
last={}
# Each subsequent turn runs on a newly opened MCP process.
for index in range(3):
    with session():
        for k,(refs,game,opts) in cases.items():
            ref=refs[index]
            original=ask(k+'Independent',ref,game,opts)
            previous,ticket=last.get(k,(None,None))
            extra=dict(since=ticket) if ticket else dict(carry=True)
            reply=ask(k+'Retained',ref,game,opts,**extra)
            assert 'ticket' in reply
            rebuilt=apply(previous,reply)
            assert rebuilt==original
            last[k]=rebuilt,reply['ticket']
            row=dict(form=reply['form'],exact=True)
            if 'replace' in reply:
                row.update(replace=reply['replace'],remove=reply['remove'])
            if not game:
                row.update(changed=rebuilt['changed'],effects=rebuilt['effects'])
                compactAsk=dict(opts,need='difference') if index else opts
                ask(k+'Mixed',ref,game,compactAsk)
            else:
                row.update(evidence={key:v for key,v in rebuilt['evidence'].items() if key!='parent'})
            report[k].append(row)
        assert saved==snapshot()
with session():
    # A fully independent visitor can recover all explanations and full results.
    for k,(refs,game,opts) in cases.items():
        ref=refs[-1]
        value,ticket=last[k]
        assert work(None,ref,game,ask=opts)==value
        r=work(None,ref,game,ask=dict(opts,since=ticket))
        assert r['replace']=={} and r['remove']==[]
        reject(ref,game,ask=dict(opts,since=last['rain' if not game else 'dock'][1]))
        reject(ref,game,ask=dict(opts,since=ticket[:-5]+'X'))
        if not game:
            assert recover(None,ref,'full')==invoke(None,recover(None,ref,'recipe'))
            bits=[]
            offset=0
            while offset is not None:
                page=work(None,ref,ask=dict(opts,carry=True,bytes=512,offset=offset))
                assert 'ticket' not in page and page['form']=='page'
                bits.append(page['json'])
                offset=page['nextOffset']
            assert json.loads(''.join(bits))==value
    reject(cases['dock'][0][-1],ask=dict(cases['dock'][2],since=last['orchard'][1]))
    assert saved==snapshot()
assert report['dock'][0]['effects']['shipped']['first']['step']==3
assert [r['effects']['fruit']['first'] for r in report['orchard']]==[None,dict(step=3,before=3,after=0),None]
assert [r['evidence']['losses'] for r in report['rain']]==[1,0,2]
assert report['coast'][0]['evidence']['changedPixels']==3900
(home/'fixed.json').write_text(compact(records))
(home/'proof.json').write_text(json.dumps(report,indent=2)+'\n')
print('PASS: exact answers after restart, cold reads, full recovery, no mutations')
