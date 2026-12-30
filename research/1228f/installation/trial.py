"""A clean home with free installed orientation and six local invocations."""
import json
import os
from pathlib import Path
import subprocess
import sys

def run(studio, root, slot, args):
    assert slot.isdigit()
    home = root.resolve()/slot
    home.mkdir(parents=True, exist_ok=True)
    bins = studio.resolve()/'node_modules/.bin'
    env = dict(HOME=str(home), MOJULO_HOME=str(home/'local'),
               PATH=str(bins)+os.pathsep+os.environ['PATH'],
               MOJULO_SEMANTIC_INDEX_DISABLED='1', MOJULO_UI_NO_FETCH='1',
               NEXT_TELEMETRY_DISABLED='1', npm_config_offline='true')
    log = home/'calls.json'
    calls = json.loads(log.read_text()) if log.exists() else []
    if args and (len(calls)>=6 or args[0] not in ('mojulo','mojulo-world')):
        sys.exit('Budget spent or unknown executable')
    cmd = args or ['mojulo','orient']
    try:
        result = subprocess.run([str(bins/cmd[0]),*cmd[1:]],cwd=home,env=env,
            input=b'',capture_output=True,timeout=120)
        status, raw = result.returncode, result.stdout+result.stderr
    except subprocess.TimeoutExpired:
        status, raw = 124, b'Time limit'
    if args:
        calls.append(dict(argv=args,exit=status))
        log.write_text(json.dumps(calls,indent=2,ensure_ascii=False)+'\n')
    (home/('reply-'+str(len(calls)) if args else 'intro')).write_bytes(raw)
    print(raw.decode('utf8','replace')[:12000])
    print('Exit',status,'·',6-len(calls),'calls remain')

if __name__=='__main__':
    run(Path(sys.argv[1]), Path(sys.argv[2]), sys.argv[3], sys.argv[4:])
