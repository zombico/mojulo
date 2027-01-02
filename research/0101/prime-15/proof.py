"""Paired requests through packed MCP. Independent process for every phase."""
import json,os,sys,subprocess,hashlib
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
def snapshot():
    return {str(p):digest(p) for folder in ['art','work-v1'] for p in (home/folder).rglob('*') if p.is_file()}
def reject(*args,**fields):
    try:r=work(None,*args,**fields)
    except RuntimeError:return
    assert r.get('ok') is False,r
# Keep the operator and reference stable across the upgrade.
new=kit
kit=Path(sys.argv[3]).resolve()
def load(name):return json.loads((here.parent/name).read_text())
cases=[
    ('painting','move a saved illustration layer',dict(start=load('prime-10/coast.json')),dict(move=dict(layer='light',by=[380,0]))),
    ('journey','snow in an existing quest',dict(start=load('prime-10/rain.json')),dict(season='winter')),
    ('model','increase an input in a stored simulation',{k:v for k,v in load('prime-14/press.json').items() if k in ['start','observe']},dict(set=dict(batch=8)))]
prior={}
with session():
    for kind,_,start,edit in cases:
        game=kind!='model'
        base=work(None,game=game,**start)
        revision=work(None,base['from'],game,**edit)
        prior[kind]=[work('before',r['from'],game) for r in [base,revision]]
saved=snapshot()
kit=new
checks=[]
with session():
    # Replay the free-form choices on later builds if visit data is available.
    visits=here/'records/visits.json'
    for visit in json.loads(visits.read_text()) if visits.exists() else []:
        if visit['arm']!='B':continue
        match=visit['calls'][0]['match']
        hit=json.loads(studio.call('forward_context',dependencies=dict(intent=match['intent'])))
        assert (hit['tool'],hit['field'],hit['relation'])==(match['owner'],match['field'],match['relation'])
    for kind,intent,_,_ in cases:
        game=kind!='model'
        route=json.loads(studio.call('forward_context',dependencies=dict(intent=intent)))
        assert route['relation']==kind and route['field']=='work'
        assert route['tool']==('design_game' if game else 'run_experiment_sweep')
        assert route['instructions']==dict(work=dict(read='guide',**{'from':'REFERENCE'}))
        assert json.loads(studio.call('forward_context',**route['more']['args']))
        for idx,old in enumerate(prior[kind]):
            ref=old['from']
            now=work('after',ref,game)
            assert now['ok'] and 'guide' in str(now)
            info=work('guide',ref,game,read='guide')
            assert info['changes']==work(None,ref,game,read='changes')['changes']
            assert info['changes']
            for key in old:
                assert old[key]==(info if key in ('next','recover') else now)[key],(kind,key)
            for fields in [dict(offset=0),dict(ask={'need':'final'}),dict(preview={})]:
                reject(ref,game,read='guide',**fields)
            reject(ref,not game,read='guide')
            value=invoke(None,info['example'],game)
            assert value['ok'] and info['example']['work']['ask']['need']==('why' if idx else 'final')
            quote=invoke(None,info['priceReview'],game)
            assert quote['form']=='quote' and quote['rounds']==3
            checks.append(dict(kind=kind,revision=bool(idx),instructionsExact=True,
                receiptFactsExact=True,changes=list(info['changes']),answer=value['form'],policy=quote['policy']))
    assert saved and snapshot()==saved
(home/'receipts.json').write_text(compact(records))
print(json.dumps(checks,indent=2))
