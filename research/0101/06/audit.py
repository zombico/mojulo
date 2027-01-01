"""Read recorded calls, sketches, relationship rows and independent browser checks."""
import json,sys,sqlite3
from hashlib import sha256
from pathlib import Path
from PIL import Image

here=Path(__file__).resolve().parent
sys.path.insert(0,str(here/'../04'))
from visit import quay
base=Path(sys.argv[1]).resolve()
load=lambda file:json.loads(file.read_text())
sha=lambda data:sha256(data).hexdigest()
source=load(here/'../03/watch.json')
source['at']=10
art=quay('Ren')
art['blocks'][-1]['paint']='#887766'
briefs=load(here/'briefs.json')
def database(path):
    db=sqlite3.connect(path.as_uri()+'?mode=ro',uri=True)
    assert db.execute('PRAGMA integrity_check').fetchone()[0]=='ok'
    rows=db.execute('SELECT ref,title,manifest_json FROM sketches').fetchall()
    designs={name:(ref,json.loads(m)) for ref,name,m in rows}
    assert len(designs)==len(rows)
    sources=db.execute('SELECT id,revision,original_json,source_json FROM concept_projections').fetchall()
    ties=db.execute('SELECT projection,recipe_ref,binding_json,linked FROM concept_targets').fetchall()
    db.close()
    return designs,sources,ties

def check_state(path,stage):
    designs,sources,ties=database(path)
    changed=stage in ['after','repair']
    for title,(ref,manifest) in designs.items():
        assert title in ['Archive','Working']
        assert manifest==quay('Ren' if changed and title=='Working' else 'Bea'),(path,title)
    refs={k:v[0] for k,v in designs.items()}
    if stage=='interrupted':
        assert not sources and not ties
        return refs
    assert set(refs)=={'Archive','Working'} and len(sources)==1
    key,revision,old,now=sources[0]
    assert revision==(2 if stage=='after' else 1)
    refSource=json.loads(json.dumps(source))
    refSource['model']['initial']['span']=2 if stage=='repair' else 3
    assert json.loads(old)==refSource
    refSource['model']['initial']['span']=2 if changed else 3
    assert json.loads(now)==refSource
    assert len(ties)==(1 if stage=='repair' else 2)
    for owner,ref,data,linked in ties:
        t=json.loads(data)
        assert key==owner and ref==t['recipeRef']==refs['Working' if linked else 'Archive']
        assert t['mode']==('linked' if linked else 'snapshot') and t['block']==45
        assert t['whenTrue']=='#1555ff' and t['whenFalse']=='#f33532'
        assert t['evaluated']==dict(revision=revision if linked else 1,value=bool(linked and changed))
    return refs

def visit(root,slot,refs):
    log=root/'logs'/str(slot)
    assert not (root/'home/state/data/mojulo-lite.db.prime-world').exists()
    calls=load(log/'calls.json')
    assert 0<len(calls)<=6
    info=dict(transport='CLI' if slot==1 else 'packed MCP',calls=[],errors=[],pages=[])
    for n,item in enumerate(calls,1):
        argv=item['argv']
        if slot==1:
            assert argv[0]=='mojulo'
            tool=argv[2] if argv[1]=='call' else 'help '+argv[2]
            args=json.loads(argv[-1]) if argv[1]=='call' else {}
        else:
            assert argv[0]=='call'
            req=json.loads(argv[2])
            tool,args=req.get('tool',argv[1]),req.get('args',req)
        assert tool in ['forward_context','create_sketch','update_sketch','help create_sketch','help run_experiment_sweep','prime_world','export_model']
        if tool=='prime_world':
            tool=args['op']
            assert tool in ['projection','previewProjection','applyProjection']
            if tool=='projection':
                tool+=' by id' if 'id' in args else ' by sketch' if 'recipeRef' in args else ' index'
        if tool=='forward_context':tool+=' '+args['path']
        info['calls'].append(tool)
        assert item['exit'] is not None
        if item['exit']:
            info['errors'].append({'call':n,'message':(log/f'reply-{n}').read_text().splitlines()[0]})
        if tool=='export_model' and not item['exit']:
            page=log/f'page-{n}.html'
            receipt=load(page.with_suffix('.check.json'))
            title=receipt['title']
            assert sha(page.read_bytes())==receipt['html'] and not receipt['errors'] and not receipt['external']
            assert receipt['wireframeChanged'] and args['ref']==refs[title] and args['observe']
            who='Ren' if title=='Working' else 'Bea'
            assert load(log/f'recipe-{n}.json')==quay(who)
            capture=log/f'frame-{n}.png'
            assert sha(capture.read_bytes())==item['png']
            im=Image.open(capture).convert('RGB')
            expected=Image.open(here/'../04'/(who.lower()+'.png')).convert('RGB')
            assert im.size==expected.size and im.tobytes()==expected.tobytes()
            info['pages'].append({**receipt,'rgb':sha(im.tobytes())})
    return info

report={}
for name,first in [('east',1),('west',2)]:
    old=base/'run'/name
    run=base/'second'/name
    final=base/'final'/name
    for root in [old,run]:
        assert load(root/'author/quay.json')==art
        original=load(root/'author/watch.json')
        original['model']['initial']['span']=2
        assert original==source
        assert (root/'author/brief.txt').read_text().strip()==briefs['author']
    for root in [run,final]:
        assert (root/'successor/brief.txt').read_text().strip()==briefs['successor']
        assert (root/'successor/handoff.txt').read_bytes()==(run/'author/handoff.txt').read_bytes()
    oldRefs=check_state(old/'home/state/data/mojulo-lite.db','interrupted')
    refs=check_state(run/'authored.sqlite','before')
    assert check_state(run/'home/state/data/mojulo-lite.db','after')==refs
    assert check_state(final/'home/state/data/mojulo-lite.db','after')==refs
    report[name]=dict(originalAuthor=visit(old,first,oldRefs),revisedAuthor=visit(run,first,refs),
        firstSuccessor=visit(run,3-first,refs),finalSuccessor=visit(final,3-first,refs))
    assert {r['title'] for r in report[name]['finalSuccessor']['pages']}=={'Archive','Working'}
repair=base/'repair'
refs=check_state(repair/'home/state/data/mojulo-lite.db','repair')
assert refs==check_state(base/'run/west/home/state/data/mojulo-lite.db','interrupted')
report['recovery']=visit(repair,1,refs)
assert {r['title'] for r in report['recovery']['pages']}=={'Archive','Working'}
print(json.dumps(report,indent=2,ensure_ascii=False))
