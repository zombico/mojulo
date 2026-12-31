"""Verify the portable record without installing the study inputs."""
from pathlib import Path
import csv,json
here=Path(__file__).resolve().parent
root=here.parents[2]
r=json.loads((here/'receipt.json').read_text())
assert r['revision']=='5521a1232536ff4f71ba1efcc1d169de8e98b739'
assert (r['files'],r['groups'],r['connections'],r['tools'],r['declarations'])==(17267,387,33949,103,103)
assert sum(r['facets'].values())==907 and r['sourceValues']==873 and r['sourceFiles']==160
assert len(r['shippedImports'])==15 and r['unresolved']==207
assert r['stage']['stage']['saved'] and not r['stage']['stage']['frame'] and r['stage']['greybox']['frame']
for name in ('control/lib/graph/era/stage.js#buildStageGeometry','control/lib/graph/form/room-light.js#solveRoomLight'):
    assert r['calls'][name]['create']==r['calls'][name]['export']==1
assert r['draw']['geometryBytes']==0 and r['draw']['change']=='uniform'
assert len(r['gpu']['gpu'])==7 and all(x['diff']==0 for x in r['gpu']['gpu'])
assert [x['valid'] for x in r['gpu']['negative']]==[False,True]
assert all(x['changed']==0 for x in r['gpu']['negative'])
assert len(r['gpu']['scenes']+r['gpu']['models'])==12
assert all(x['exact'] for x in r['gpu']['scenes']+r['gpu']['models'])
c=r['cast']
assert len(c['moduleSources'])==43 and c['matched']==sum(bool(v) for v in c['moduleSources'].values())==14
assert len(c['handTests'])==4
for actor in ['ira','tavi']:
    off,on=[v for v in c['handTests'] if v['actor']==actor]
    assert not off['joints'] and on['joints'] and off['passed'] and not on['passed']
    assert off['err']<.001<=on['err'] and off['count']==on['count']
assert len(r['suites'])==62 and set(r['suites'].values())=={'pass'}
for p in r['suites']:assert (root/p).is_file(),p
for name,n in [('routes',24),('recovery',23)]:
    rows=list(csv.DictReader((here/(name+'.tsv')).open(),delimiter='\t'))
    assert len(rows)==n
    for row in rows:
        for p in row.get('implementation','').split():assert (root/p).is_file()
print('02 evidence verified. Stage handoff and C17 hand motion remain open.')
