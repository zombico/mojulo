"""Run one paid public CLI command per invocation. Keep raw replies private."""
import os,sys,json,subprocess,hashlib,time,fcntl
from pathlib import Path
here=Path(__file__).resolve().parent
root=Path(sys.argv[1]).resolve()
slot=sys.argv[2]
assert slot in json.loads((here/'briefs.json').read_text())
home=root/slot
home.mkdir(exist_ok=True)
assert not (home/"closed").exists()
argv=sys.argv[3:]
assert argv and argv[0] in ('help','call','script','mojulo-world') or argv and argv[0].startswith('pack_')
bins=root/'studio/node_modules/.bin'
env=dict(PATH=str(bins)+':'+os.environ['PATH'],HOME=str(home),MOJULO_HOME=str(home/'state'),TMPDIR=str(home),
         MOJULO_HOST='chatgpt',MOJULO_SURFACE='box',MOJULO_UI_NO_FETCH='1',MOJULO_SEMANTIC_INDEX_DISABLED='1',
         MOJULO_CHROMIUM=os.environ['MOJULO_CHROMIUM'],npm_config_offline='true',NEXT_TELEMETRY_DISABLED='1',
         NODE_COMPILE_CACHE=str(root/'cache'))
with (home/'lock').open('a') as lock:
    fcntl.flock(lock,fcntl.LOCK_EX)
    log=home/'calls.json'
    calls=json.loads(log.read_text()) if log.exists() else []
    assert len(calls)<6 and not (home/'closed').exists()
    n=len(calls)+1
    calls.append(dict(args=argv,exit=None))
    log.write_text(json.dumps(calls,indent=2))
    cmd=[str(bins/'mojulo'),*argv] if argv[0]!='mojulo-world' else [str(bins/argv[0]),*argv[1:]]
    start=time.monotonic()
    with (home/f'reply{n}').open('wb') as f:
        try:code=subprocess.run(cmd,env=env,cwd=home,timeout=150,stdout=f,stderr=subprocess.STDOUT,stdin=subprocess.DEVNULL).returncode
        except subprocess.TimeoutExpired:code=124
    data=(home/f'reply{n}').read_bytes()
    calls[-1].update(exit=code,seconds=round(time.monotonic()-start,2),sha256=hashlib.sha256(data).hexdigest())
    log.write_text(json.dumps(calls,indent=2)+'\n')
    print(slot,n,code,len(data),data[:550].decode(errors='replace'),flush=True)
