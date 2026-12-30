"""Run an instructed visit in a prepared directory. This command logger is not a sandbox."""
import json
import os
from pathlib import Path
import subprocess
import sys

VERSION = '4.0.0-rc.3.f06b.1'

def visit(root, slot, args):
    assert slot in range(1,10)
    lane = slot
    workspace = root/'visits'/str(lane)
    log = root/'logs'/str(slot)
    log.mkdir(parents=True, exist_ok=True)
    if (log/'closed').exists():
        sys.exit('Visit closed')
    workspace.mkdir(parents=True,exist_ok=True)
    bins = root/'kit/studio/node_modules/.bin'
    home = workspace/'state'
    executables = {name:bins/name for name in ("mojulo","mojulo-world")}
    env = dict(HOME=str(workspace), MOJULO_HOME=str(home), PATH=str(bins)+os.pathsep+os.environ['PATH'],
               MOJULO_SEMANTIC_INDEX_DISABLED='1', MOJULO_UI_NO_FETCH='1',
               NEXT_TELEMETRY_DISABLED='1', npm_config_offline='true')
    def invoke(argv):
        return subprocess.run([executables[argv[0]],*argv[1:]],env=env,cwd=workspace,stdin=subprocess.DEVNULL,
                              capture_output=True,timeout=120)
    if not args:
        if (log/'intro').exists():
            print((log/'intro').read_text())
            return
        for exe in executables:
            p=invoke([exe,'--version'])
            assert p.returncode==0 and p.stdout.decode().strip().removeprefix('mojulo ')==VERSION
        intro = f'Isolated candidate home ready. Both CLI versions verified {VERSION}. Setup and orient complete.\n'
        p=invoke(['mojulo','orient'])
        assert not p.returncode
        intro+=(p.stdout+p.stderr).decode('utf8','replace')[:12000]
        (log/'intro').write_text(intro)
        print(intro)
        return
    record=log/'calls.json'
    calls=json.loads(record.read_text()) if record.exists() else []
    if not (log/'intro').exists() or len(calls)>=6 or args[0] not in executables:
        sys.exit('Check orientation, command or budget')
    argv=args.copy()
    if '--json' in args:
        idx=args.index('--json')+1
        if idx<len(args) and args[idx].lstrip().startswith('{'):
            (log/'args.json').write_text(args[idx])
            argv[idx]='@'+str(log/'args.json')
    try:
        p=invoke(argv)
        code,raw=p.returncode,p.stdout+p.stderr
    except subprocess.TimeoutExpired:
        code,raw=124,b'Time limit'
    calls.append(dict(argv=args,exit=code))
    record.write_text(json.dumps(calls,indent=2,ensure_ascii=False)+'\n')
    (log/('reply-'+str(len(calls)))).write_bytes(raw)
    print(raw.decode('utf8','replace')[:12000])
    print('Exit',code,'·',6-len(calls),'calls remain')

if __name__=='__main__':
    visit(Path(__file__).resolve().parent,int(sys.argv[1]),sys.argv[2:])
