"""Recount the fixed ten visits and optionally compare to the local study."""
import hashlib
import json
from pathlib import Path
import sys

here = Path(__file__).resolve().parent
prior = here.parents[1] / '1228f' / 'craft'


def read(path):
    return json.loads(path.read_text())


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def tally(visits, notes):
    page = frame = revision = 0
    for n, v in visits.items():
        page += any('page' in c for c in v['calls'])
        frame += any('image' in c for c in v['calls'])
        revision += notes.get(n, {}).get('visible', False)
    return page, frame, revision


data = read(here / 'results.json')
visits = data['visits']
notes = read(here / 'review.json')
old = read(prior / 'results.json')
slots = {str(i) for i in range(1, 11)}
assert set(visits) == set(notes) == slots
assert data['adapter'] == sha(prior.parent / 'loop/visit.py')
assert data['briefs'] == sha(prior / 'briefs.json')
assert data['observationModule'] == '4c91cbdea7a0e1105cd99f64f8f5a2bbeed007fa81255fe5ca8df4046ecc27cb'
baseline = {n: old[n] for n in slots}
assert tally(baseline, {})[:2] == (5, 2)
assert all(sum('image' in c for c in v['calls']) < 2 for v in baseline.values())
for surface in ('CLI', 'MCP'):
    assert len({v['orientation'] for v in visits.values() if v['surface'] == surface}) == 1
for n, v in visits.items():
    assert all(v[key] == old[n][key] for key in ('surface', 'brief'))
    assert v['surface'] == ('CLI' if int(n) % 2 else 'MCP')
    calls = v['calls']
    assert 0 < len(calls) <= 6 and all(isinstance(c['exit'], int) for c in calls)
    assert v['frames'] == [i for i,c in enumerate(calls, 1) if 'image' in c]
    for c in calls:
        assert c['observed'] == ('image' in c)
        if c.get('outside'):
            assert c['exit'] == 124 and 'page' not in c and 'image' not in c
        if c['observed']:
            assert c['tool'] == 'export_model' and c['exit'] == 0 and c['ref']
            assert c['observation']['captured'] and c['observation']['sha256'] == c['page']
    assert notes[n]['verdict'] and notes[n]['evidence']
    if notes[n]['visible']:
        assert v['pairs']
    for pair in v['pairs']:
        a, b = pair['from'], pair['to']
        assert a in v['frames'] and b in v['frames'] and pair['edits']
        first, last = calls[a-1], calls[b-1]
        assert first['ref'] == last['ref'] == pair['ref']
        assert all(first[k] != last[k] for k in ('image', 'recipe', 'page'))
        assert 0 < pair['over12'] <= pair['pixels'] and 12 < pair['max'] <= 255
        for i in pair['edits']:
            edit = calls[i-1]
            assert a < i < b and edit['tool'] in ('update_sketch','update_character')
            assert edit.get('ref') == pair['ref'] and edit['exit'] == 0 and edit['ok'] and 'error' not in edit

reopened = read(here / 'reopen.json')
assert reopened['page'] == visits['10']['calls'][5]['page']
assert not reopened['errors'] and not reopened['requests']
assert reopened['openingDifference'] == 9553
assert tally(visits, notes) == (6, 4, 3)
assert all(len(v['calls']) == 6 for v in visits.values())
assert sum(c['tool']=='create_character' and c['exit']==124 for v in visits.values() for c in v['calls']) == 9
plans = read(here / 'fit.json')
expected = {f'{n}-{i}':c['recipe'] for n, v in visits.items() if v['brief'] == 'workshop'
            for i,c in enumerate(v['calls'],1) if 'recipe' in c}
assert {k:row['recipe'] for k,row in plans.items()} == expected
assert visits['3']['calls'][1]['outside']['world.html'] == visits['3']['calls'][4]['outside']['world.html'] == visits['3']['calls'][5]['page']
assert visits['6']['calls'][1]['outside']['world.html'] == visits['6']['calls'][5]['outside']['world.html']
for key, artifact in data['riverLastWrites'].items():
    n, i = key.split('-')
    call = visits[n]['calls'][int(i)-1]
    assert artifact['page'] == call.get('page',call.get('outside',{}).get(artifact['name']))
    assert min(artifact['untilWriteMs'],artifact['afterWriteMs'])>=0

print('visits with page / first frame / visibly revised frame')
for k in ['all', 'workshop', 'portrait', 'river', 'CLI', 'MCP']:
    subset = {i:v for i,v in visits.items() if k in ('all', v['brief'], v['surface'])}
    print(k, len(subset), tally(subset, notes))

if len(sys.argv) > 1:
    from collect import collect, river_files
    assert river_files() == data['riverLastWrites']
    import subprocess
    study = Path(sys.argv[1])
    assert json.loads(subprocess.check_output(['node', here/'fit.mjs', study])) == plans
    assert sha(study / 'visit.py') == data['adapter']
    assert sha(study / 'kit/studio/node_modules/mojulo/lib/mcp/tools/visual-observation.js') == data['observationModule']
    assert read(study / 'pack.json')['version'] == data['worldRuntime']
    assert all(collect(int(n)) == visits[n] for n in visits)
    from PIL import Image, ImageChops
    room = study / 'logs' / '10'
    if (room / 'page-6-open.png').exists():
        assert sha(room / 'page-6-open.png') == reopened['frames']['open']
        final = Image.open(room / 'frame-6.png').convert('RGB')
        def changes(name):
            rgb = Image.open(room / name).convert('RGB')
            r,g,b = ImageChops.difference(final, rgb).split()
            return ImageChops.lighter(ImageChops.lighter(r,g),b).point(lambda v:255 if v>12 else 0)
        repeated = changes('page-6-open.png')
        edited = changes('frame-4.png')
        assert repeated.histogram()[-1] == reopened['openingDifference']
        assert repeated.getbbox() == (305,222,432,369)
        assert edited.histogram()[-1] - edited.crop(repeated.getbbox()).histogram()[-1] == 370111
    print('Raw receipts and images match.')
