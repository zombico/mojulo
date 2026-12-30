"""Verify the F07 trial inputs and published observations without the workspaces."""
import json
from pathlib import Path
import re

here = Path(__file__).resolve().parent
app = here.parents[2]/"control/lib/mcp"
guidance = (app/"server.js").read_text()
guide = (app/"catalysts/fit-sand-surface.md").read_text().split('## @start')[1].split('## @fit')[0]
spec = json.JSONDecoder().raw_decode(guide.split('and spec ',1)[1])[0]
assert spec['form'] == 'realistic' and spec.get('head','relational') == 'relational'
assert spec['sandSurface']['plate'] and spec['outfit']
assert 'emote' in guide and 'portrait:"fitted"' in guidance
assert '1–400 boxes' in guidance and 'brief.unread' in guidance
visits = json.loads((here/'visits.json').read_text())
briefs = json.loads((here/'briefs.json').read_text())
for name, visit in visits.items():
    assert visit['brief'] in briefs and len(visit['calls'])<=6
    assert all(isinstance(c['code'], int) for c in visit['calls'])
    for f,d in visit['files'].items():
        assert d['size']>0 and re.fullmatch('[0-9a-f]{64}',d['sha256'])
    print(name, visit['brief'], len(visit['calls']), [k for k in visit['files'] if k.endswith('.html')])
control=json.loads((here/'control.json').read_text())
assert {**spec, 'emote':'listening'} == control['create']['spec']
assert control['result']['take']=='listening' and control['result']['portrait']=='fitted'
assert len({x['introSHA256'] for x in visits.values()}) == 2
for obs in json.loads((here/'viewing.json').read_text()):
    if obs['visit']=='operator':
        assert obs['sha256'] == control['htmlSHA256']
        assert obs['play'] and obs['pixelsChanged'] > 0 and not obs['errors'] and not obs['network']
        continue
    v=visits[obs['visit']]
    assert v['files'][obs['source']]['sha256']==obs['sha256']
    assert not obs['network']
    assert obs['errors'] or len(obs['frames'])==2
