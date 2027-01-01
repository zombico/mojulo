"""Linux visit. Give each arm its own empty directory. One process per call."""
import fcntl, json, os, subprocess, sys, time, tempfile
from pathlib import Path

base = Path(__file__).resolve().parent
folder, mode, phase = sys.argv[1:4]
folder, phase = Path(folder), int(phase)
assert mode in ('full','focus') and phase in (1,2)
folder.mkdir(exist_ok=True, parents=True)
def encode(obj):
    return json.dumps(obj, ensure_ascii=False, separators=(',',':'))
def emit(reply):
    print(encode(reply))

with (folder / 'lock').open('w') as lock:
    fcntl.flock(lock, fcntl.LOCK_EX)
    path = folder / 'visit.json'
    state = json.loads(path.read_text()) if path.exists() else dict(mode=mode, stages=[], steps=[])
    assert state['mode'] == mode
    i = len(state['steps'])
    opening = len(sys.argv)==4
    if opening and len(state['stages']) >= phase:
        sys.exit('Already opened')
    if opening:
        assert len(state['stages'])==phase-1 and i==(phase-1)*3
        request = None
    else:
        assert len(sys.argv)==5 and len(state['stages'])==phase
        if i>=phase*3 or any(s['reply'].get('status')=='saved' for s in state['steps'] if isinstance(s['reply'],dict)):
            sys.exit('Stage closed')
        try:
            request = json.loads(sys.argv[4])
        except ValueError:
            request = {}
        if request is None or len(sys.argv[4].encode())>65536:
            request = {}
    data = dict(mode=mode,stage=phase,request=request,steps=state['steps'])
    if state['stages']:
        data['expected']=state['stages'][0]['revision']
    start=time.monotonic_ns()
    with tempfile.TemporaryFile() as src, tempfile.TemporaryFile() as out:
        src.write(encode(data).encode())
        src.seek(0)
        p=subprocess.Popen(['node',base/'desk.mjs'],stdin=src,stdout=out)
        _,status,usage=os.wait4(p.pid,0)
        p.returncode=os.waitstatus_to_exitcode(status)
        out.seek(0)
        result=json.load(out) if not p.returncode else dict(reply=dict(error='stage process failed'))
    reply=result['reply']
    result.update(peakKiB=usage.ru_maxrss,ms=round((time.monotonic_ns()-start)/1e6),
        output=len(encode(reply).encode()),started=time.time_ns())
    if opening:
        assert 'revision' in result, reply
        state['stages'].append(result)
    else:
        state['steps'].append(dict(request=request,**result))
    tmp=path.with_suffix('.tmp')
    tmp.write_text(encode(state))
    tmp.replace(path)
    emit(reply)
