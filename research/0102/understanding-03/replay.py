"""Recreate the first turn only, in clean homes, charging all its calls."""
import json
from pathlib import Path
import subprocess
import sys
from handoff import release

here = Path(__file__).resolve().parent
source, root, kit = [Path(arg).resolve() for arg in sys.argv[1:]]
original = json.loads((source/'config.json').read_text())['install']
subprocess.run([sys.executable, '-B', here.parent/'understanding-02/setup.py', original, root], check=True)
for seat in ('1','2'):
    def seed(study):
        return json.loads((study/seat/'seed-reply1.txt').read_text())['from']
    ledger = json.loads((source/seat/'log.json').read_text())
    first = [entry for entry in ledger if entry['turn'] == 1]
    if len(first) != 3 or any(c['exit'] for c in first):
        raise ValueError('This paired replay expects three successful calls in turn one.')
    for entry in first:
        args = [arg.replace(seed(source),seed(root)) for arg in entry['argv']]
        subprocess.run([sys.executable, '-B', root/'visit.py', seat, *args], check=True, stdout=subprocess.DEVNULL)
        name = f"reply{entry['n']}.txt"
        before, after = [(study/seat/name).read_text() for study in (source,root)]
        # Absolute filenames belong to the studio and affect painting references.
        if entry['n'] == 3:
            before = before.replace(json.loads(before)['from'],json.loads(after)['from'])
        expected = before.replace(str(source),str(root)).replace(seed(source),seed(root))
        if expected != after:
            raise ValueError(f"Seat {seat}, call {entry['n']} differs in the replay")
    release(root,seat)
for port in ('MCP','CLI'):
    assert (source/(port+'.txt')).read_bytes() == (root/(port+'.txt')).read_bytes()
config = root/'config.json'
config.write_text(json.dumps({**json.loads(config.read_text()),'install':str(kit)}))
