"""Check the visit record. Optionally verify the captured files in a local study directory."""
from pathlib import Path
import hashlib
import json
import re
import sys

here = Path(__file__).resolve().parent
visits = json.loads((here / 'results.json').read_text())
verification = json.loads((here / 'verification.json').read_text())
briefs = json.loads((here / 'briefs.json').read_text())
prior = json.loads((here.parent / 'beauty/briefs.json').read_text())
assert all(briefs[k] == prior[k] for k in ('portrait', 'river'))
assert set(map(int, visits)) == set(range(1, 11)) | {21}
seen = {}
for key, visit in visits.items():
    slot = int(key)
    calls = visit['calls']
    assert len(calls) == 6 and visit['surface'] == ('CLI' if slot % 2 else 'MCP')
    if slot != 21:
        assert visit['brief'] in briefs
        assert visit['guide'] == ('initial' if slot <= 6 else 'updated')
    for i, c in enumerate(calls, 1):
        obs = c.get('observation', {})
        if obs:
            assert obs['sha256'] == c['page']
        assert ('image' in c) == bool(obs.get('captured'))
        if 'image' in c:
            assert c['exit'] == 0
            seen.setdefault(slot, []).append(i)
        for field, ext in [('image', 'png'), ('page', 'html'), ('recipe', 'json')]:
            if field not in c:
                continue
            assert re.fullmatch('[a-f0-9]{64}', c[field])
            if len(sys.argv) > 1:
                base = Path(sys.argv[1]) / ('next' if 7 <= slot <= 10 else '.')
                name = 'frame' if field == 'image' else field
                data = (base / 'logs' / key / f'{name}-{i}.{ext}').read_bytes()
                assert hashlib.sha256(data).hexdigest() == c[field]

assert seen == {1: [4], 4: [6], 21: [2, 4, 6]}
for slot in ('7', '10'):
    calls = visits[slot]['calls']
    assert calls[0]['id'] == 'stage'
    room = verification['reopens'][slot]
    assert any(c.get('kind') == 'stage' and c.get('ref') == room['ref']
               and c['tool'] == 'create_sketch' for c in calls)
    assert not room['requests'] and not room['errors'] and room['frames']['open']
    if slot == '10':
        assert room['page'] == calls[-1]['page']
    else:
        assert all('page' not in c for c in calls)
for slot in ('8', '9'):
    assert visits[slot]['calls'][1]['section'] == 'hero-outfit'
lamp = verification['lamp']
assert len({c['ref'] for c in visits['21']['calls']}) == 1
assert [e['normalMaps'] for e in lamp['exports']] == [17, 17, 0]
a, b, _ = lamp['exports']
assert a['firstLight'] == b['firstLight'] and len(set(a['firstLight']['key'])) == 1
assert lamp['hue']['changed'] == 11018 and lamp['hue']['box'] == [173, 72, 278, 212]
print('10 visits, 2 first images, 0 observed revisions. Two operator reopens and one lamp control.')
