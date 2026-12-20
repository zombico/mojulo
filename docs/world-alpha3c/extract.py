"""Run from an unpacked Study-52.zip with Python and NumPy. Only routing records leave the study."""
import json
import subprocess
import sys
import tempfile
import shutil
from pathlib import Path

def export(root, name):
    registries = json.loads((root/'registry.json').read_text())
    events = json.loads((root/'evidence.json').read_text())
    panel = []
    answers = []
    for i, registry in enumerate(registries):
        flips = ''.join(str(a) for a in range(8) if f'P{a}1 W0' in registry)
        # Fixed width: domain, case (two digits), priority, revision, limit,
        # two attempted routes and their two numerical-match flags.
        records = [f'{d}{c:02d}{p[1:]}{l[1]}{a}{b}{y}{z}'
                   for s,g,d,c,p,l,a,b,y,z in events if s == i]
        assert len(records)==128 and all(len(r)==10 for r in records)
        panel.append([flips, ''.join(records)])
        answers.append([''.join(str(registry[f'P{a}{int(v and str(a) in flips)} {d}{b}'])
                                for d in 'WL' for a in range(8) for b in range(8)) for v in (0,1)])
    for suffix, rows in [('events',panel), ('answers',answers)]:
        Path(__file__).with_name(f'{name}-{suffix}.json').write_text('[\n'+',\n'.join(map(json.dumps,rows))+'\n]\n')

export(Path.cwd(),'main')
with tempfile.TemporaryDirectory() as td:
    root=Path(td)
    shutil.copy('inputs.npz',root)
    source=Path('world.py').read_text().replace('range(12)','range(36)').replace('5200+seed','7300+seed')
    (root/'world.py').write_text(source)
    subprocess.run([sys.executable,'world.py'],cwd=root,check=True)
    export(root,'confirm')
