"""Six-call bare CLI trial on Linux. Keep each visit in a fresh home."""
import fcntl
import json
import os
from pathlib import Path
import subprocess
import sys

root = Path(__file__).resolve().parent
slot = int(sys.argv[1])
assert 1 <= slot <= 30
work = root / 'homes' / str(slot)
log = root / 'logs' / str(slot)
work.mkdir(exist_ok=True, parents=True)
log.mkdir(exist_ok=True, parents=True)
bins = root / 'kit/studio/node_modules/.bin'
version = '4.0.0-rc.3.f06e.1'
env = dict(HOME=str(work), MOJULO_HOME=str(work/'state'), TMPDIR=str(work),
           PATH=str(bins)+os.pathsep+os.environ['PATH'], MOJULO_UI_NO_FETCH='1',
           MOJULO_SEMANTIC_INDEX_DISABLED='1', NEXT_TELEMETRY_DISABLED='1', npm_config_offline='true')

def run(argv):
    return subprocess.run([bins/argv[0], *argv[1:]], cwd=work, env=env,
                          capture_output=True, stdin=subprocess.DEVNULL, timeout=120)

with (root/'runner.lock').open('a') as lock:
    fcntl.flock(lock, fcntl.LOCK_EX)
    if (log/'closed').exists():
        sys.exit('Closed')
    args = sys.argv[2:]
    intro = log/'intro'
    allowed = ('mojulo', 'mojulo-world')
    if not args:
        if not intro.exists():
            for exe in allowed:
                p = run([exe, '--version'])
                assert p.returncode == 0 and p.stdout.decode().strip().removeprefix('mojulo ') == version
            p = run(['mojulo', 'orient'])
            assert not p.returncode
            intro.write_bytes(p.stdout+p.stderr)
        print(intro.read_text()[:12000])
        sys.exit()
    record = log/'calls.json'
    calls = json.loads(record.read_text()) if record.exists() else []
    if not intro.exists() or args[0] not in allowed or len(calls) >= 6:
        sys.exit('Check orientation, command or budget')
    calls.append(dict(argv=args, exit=None))
    record.write_text(json.dumps(calls, indent=2))
    argv = args.copy()
    if '--json' in args:
        i = args.index('--json')+1
        if i < len(args) and args[i].lstrip().startswith('{'):
            path = log/'args.json'
            path.write_text(args[i])
            argv[i] = '@'+str(path)
    try:
        p = run(argv)
        code, raw = p.returncode, p.stdout+p.stderr
    except subprocess.TimeoutExpired:
        code, raw = 124, b'Time limit'
    calls[-1]['exit'] = code
    record.write_text(json.dumps(calls, indent=2))
    (log/f'reply-{len(calls)}').write_bytes(raw)
    print(raw.decode('utf8','replace')[:12000])
    print('Exit',code,'·',6-len(calls),'calls remain')
