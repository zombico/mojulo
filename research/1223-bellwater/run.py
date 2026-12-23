"""Run with python run.py PATH_TO_WORLD_ENGINE > trial.json (without -O)."""
import datetime
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile

if not __debug__:
    raise SystemExit("Tests require assertions. Run without -O.")
root = Path(sys.argv[1] if len(sys.argv) > 1 else 'engine').resolve()
os.environ['PYTHONDONTWRITEBYTECODE'] = '1'
record = {
    'utc': datetime.datetime.now(datetime.timezone.utc).isoformat(),
    'reference_commit': '6a2308c228d91cf182e75b5af583d6a1eb1dcb50',
    'python': sys.version.split()[0],
    'node': subprocess.check_output(['node', '--version'], text=True).strip(),
    'steps': [],
    'full_mesh': [],
}
with tempfile.TemporaryDirectory() as d:
    db = str(Path(d) / 'bellwater.db')

    def call(*args):
        cmd = [sys.executable, str(root / 'world.py'), '--db', db, *args]
        result = json.loads(subprocess.check_output(cmd, text=True))
        if isinstance(result, dict):
            result.pop('host_file', None)
            result.pop('commands', None)
        record['steps'].append([' '.join(args).replace(db + '.host', '<local-grant>'), result])
        return result

    def review():
        return call('--session', '1', 'review', 'private')

    boot = call()
    call('catalog')
    first = review()
    assert call('status')['pending'] == first
    assert review() == {'status': 'SUPPRESSED', 'checks': 0, 'previous': first}
    call('--session', '1', '--host', db + '.host', 'weather', '1.8', '35', '-0.22')
    edited = call('status')
    assert edited['rev'] == 1 and not edited['pending']
    assert boot['screen'] == edited['screen'] == '000000010101'
    second = review()
    assert second['ticket'] != first['ticket']
    assert first['code'] == second['code'] == '000200111121'
    final = call('status')
    assert final['screen'] == boot['screen'] and final['pending'] == second
    call('log')

    codes = [boot['screen'], first['code']]
    for state, receipt in [(boot, first), (edited, second)]:
        request = dict(weather=state['weather'], verify=codes)
        rows = json.loads(subprocess.check_output(
            ['node', str(root / 'geometry/live.mjs')], input=json.dumps(request), text=True))
        assert rows == [receipt['before'], receipt['rays']]
        record['full_mesh'].append(dict(weather=request['weather'], measurements=dict(zip(codes, rows))))
print(json.dumps(record, indent=2))
