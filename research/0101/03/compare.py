"""Scripted, crossed CLI / packed stdio handoff on a fresh isolated kit."""
import json
from pathlib import Path
import subprocess
import sys

here = Path(__file__).resolve().parent
brief = json.loads((here/'watch.json').read_text())
def invoke(slot, request=None):
    args = []
    if request is not None:
        tool = 'run_experiment_sweep'
        if slot == 1:
            args = ['mojulo','call',tool,'--json',json.dumps(request)]
        else:
            args = ['call','pack_plan',json.dumps(dict(tool=tool,args=request))]
    if '--replay' not in sys.argv:
        subprocess.run([sys.executable, 'visit.py', str(slot), *args],check=True,stdout=subprocess.DEVNULL)
    if not args: return
    logs = Path('logs')/str(slot)
    indices[slot] += 1
    n = indices[slot]
    row = json.loads((logs/'calls.json').read_text())[n-1]
    assert row == dict(argv=args,exit=0), row['exit']
    return json.JSONDecoder().raw_decode((logs/f'reply-{n}').read_text())[0]

indices = {1:0, 2:0}
for slot in indices: invoke(slot)
proof = []
for span in [2,3]:
    brief['model']['initial']['span'] = span
    source = [invoke(i, dict(model=brief['model'])) for i in indices]
    assert source[0] == source[1]
    saved = [invoke(i, dict(inherit=brief)) for i in indices]
    assert saved[0] == saved[1]
    copies = [invoke(i,dict(resume=saved[2-i]['resume'])) for i in indices]
    assert copies[0] == copies[1]
    expected = [dict(step=r['step'],state=dict(ren=r['state']['ren'])) for r in source[0]['trace'][brief['at']:]]
    assert copies[0]['trace'] == expected
    proof.append(dict(span=span,kept=list(saved[0]['reads']),omitted=saved[0]['omitted'],
                      ren=[r['state']['ren'] for r in expected]))
for i in indices:
    assert len(json.loads(Path(f'logs/{i}/calls.json').read_text())) == 6
    assert not list(Path(f'logs/{i}').glob('*.png'))
    assert not list(Path(f'logs/{i}').glob('*.html'))
print(json.dumps(dict(calls=indices,crossed=proof),indent=2))
