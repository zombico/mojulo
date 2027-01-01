"""Compare equivalent runs in fresh processes on Linux with control dependencies installed."""
import json
import os
import subprocess
import sys
from pathlib import Path
from tempfile import TemporaryDirectory

if sys.platform != 'linux':
    sys.exit('This probe reads Linux wait4 peak RSS in KiB.')
here = Path(__file__).resolve().parent
visit = json.loads((here / 'visit.json').read_text())
core = """
import {readFileSync} from 'node:fs'
import {rehearseSwordGame} from './lib/world/sword-game.js'
const visit = JSON.parse(readFileSync(0))
console.log(JSON.stringify(visit.map(row => rehearseSwordGame(row.args.gameplay))))
"""


def run(label, args, payload):
    with TemporaryDirectory() as home:
        env = dict(os.environ, HOME=home, MOJULO_HOME=home, MOJULO_KEPT='off',
                   MOJULO_SEMANTIC_INDEX_DISABLED='1', MOJULO_UI_NO_FETCH='1')
        path = Path(home)
        data = path / 'input'
        data.write_text(json.dumps(payload))
        with data.open() as src, (path / 'output').open('w') as dest:
            proc = subprocess.Popen(['node', *args], cwd=here.parents[2] / 'control',
                                    env=env, stdin=src, stdout=dest)
            _, status, usage = os.wait4(proc.pid, 0)
            proc.returncode = os.waitstatus_to_exitcode(status)
            if proc.returncode:
                raise SystemExit(f'{label} failed ({proc.returncode})')
        print(label, round(usage.ru_maxrss / 1024), 'MiB peak RSS', flush=True)
        return json.loads((path / 'output').read_text())


single = run('Core, first call', ['--input-type=module', '-e', core], visit[:1])[0]
batch = run('Core, six calls', ['--input-type=module', '-e', core], visit)
cli = run('CLI, first call', ['scripts/mcp-stdio.mjs', 'call', visit[0]['tool'], '--json', '-'], visit[0]['args'])
assert len(batch) == 6 and single == batch[0] == cli
print('First result identical in all three runs')
