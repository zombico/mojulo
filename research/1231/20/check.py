"""Validate the study and independently reject mutations to its evidence."""
import sys,json,hashlib,copy
from pathlib import Path
here=Path(__file__).resolve().parent
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def check(r):
    assert r['briefs']==sha(here/'commissions.json')
    assert r['adapter']==sha(here/'../../1228f/loop/visit.py')
    assert r['archive']==json.loads((here/'../18/results.json').read_text())['archive']
    a,b=r['maker'],r['heir']
    assert len(a)==len(b)==6 and all(x['exit']==0 for x in a+b)
    assert all(x['command'][0]=='call' for x in a)
    assert all(x['command'][0]=='mojulo' for x in b)
    old,new=r['source'],r['revision']
    assert old['ref']!=new['ref']
    assert all(c['ref']==old['ref'] for c in a[3:])
    assert all(c['ref']==new['ref'] for c in b if 'ref' in c)
    for state,calls in [(old,a),(new,b)]:
        page=calls[state['call']-1]
        assert page['page']==page['observation']['sha256']==state['files']['world.html']
        assert state['files']['recipe.json']==page['recipe']
        assert page['frame'] and page['observation']['captured']
        archive=state['archive']
        assert archive['bytes']==calls[archive['call']-1]['bytes']
        assert set(state['files'])=={'world.html','recipe.json','README.md','model.glb'}
    assert b[0]['input']['manifest']==old['manifest']
    assert b[1]['page']==a[4]['page'] and b[1]['recipe']==a[4]['recipe'] and b[1]['frame']
    assert b[3]['command'][2]=='update_sketch' and b[3]['input']['ref']==new['ref']
    assert b[3]['input']['manifest']==new['manifest']
    assert b[4]['page']!=b[1]['page'] and b[4]['recipe']!=b[1]['recipe']
    other=copy.deepcopy(new['manifest'])
    light=old['manifest']['lights'][0]['at']
    moved=other['lights'][0]['at']
    bench=next(x for x in other['props'] if x['kind']=='workbench')
    assert light[0]<bench['at'][0]<moved[0] and light[2]==moved[2]
    other['lights'][0]['at']=light
    assert other==old['manifest']
    assert r['recipeChanges']==['/lights/0/at/0','/lights/0/at/1']
    assert old['camera']==new['camera'] and old['walk']==new['walk']
    assert old['lamps'][0]['at']==light and new['lamps'][0]['at']==moved
    assert old['flames'][0]['at'][:2]==light[:2] and new['flames'][0]['at'][:2]==moved[:2]
    assert old['flames'][0]['c']==new['flames'][0]['c']
    assert old['fit']['findings']==new['fit']['findings']
    assert any(x['code']=='bounds-overlap' and x['object']=='fret-press' for x in new['fit']['findings'])
    for prop in other['props']:
        assert all(k.endswith('/lt') for k in r['renderChanges']['stage:prop:'+prop['id']])
    assert sum(any(k.endswith('/lt') for k in v) for v in r['renderChanges'].values())==10
    runs=r['replays']
    views={'spawn','far','orbit','reverse'}
    for label,q in runs.items():
        f=(new if label=='final' else old)['files']
        assert q['html']==f['world.html'] and not q['external'] and not q['errors']
        assert not q['orbit']['errors'] and not q['reverse']['errors']
        assert set(q['views'])==views and len(set(q['views'].values()))==4
    assert runs['first']['views']==runs['inherit']['views']
    assert set(r['inheritance'])==set(r['edit'])==views
    for k in views:
        assert r['inheritance'][k]['changed']==0
        assert r['edit'][k]['over12']>0
    lamp=r['edit']['spawn']
    assert lamp['before']['centre'][0]<lamp['width']/2<lamp['after']['centre'][0]
    assert r['edit']['orbit']['after']['pixels']==0 and r['edit']['reverse']['after']['pixels']>0
if __name__=='__main__':
    r=json.loads((Path(sys.argv[1]) if len(sys.argv)>1 else here/'results.json').read_text())
    check(r)
    for name in ('extra call','wrong original','missing edit','moved bench','changed camera'):
        x=copy.deepcopy(r)
        if name=='extra call':x['maker'].append(x['maker'][0])
        if name=='wrong original':x['heir'][1]['page']='other'
        if name=='missing edit':x['revision']['manifest']['lights']=x['source']['manifest']['lights']
        if name=='moved bench':x['revision']['manifest']['props'][0]['at'][0]+=0.01
        if name=='changed camera':x['revision']['camera'][0]['pos'][1]+=0.1
        try:check(x)
        except AssertionError:continue
        raise AssertionError(name)
    print('PASS handoff, two six-call ledgers, four views, visible revision, five negative controls')
