"""Linux single-operator meter. Use a fresh output directory per visit."""
from pathlib import Path
import fcntl, json, os, subprocess, sys, time, tempfile
root=Path(sys.argv[1]).resolve()
root.mkdir(parents=True,exist_ok=True)
desk=Path(__file__).resolve().with_name('desk.mjs')
with (root/'lock').open('w') as lock:
    fcntl.flock(lock,fcntl.LOCK_EX)
    log=root/'visit.json'
    records=json.loads(log.read_text()) if log.exists() else []
    if len(records)>=7 or records and records[-1].get('sealed'):
        sys.exit('Visit closed')
    if bool(records)!=(len(sys.argv)==3):
        sys.exit('Open once with the output directory, then add one quoted JSON argument.')
    if not records:
        req=None
    else:
        try: req=json.loads(sys.argv[2])
        except ValueError: req={}
        if type(req)!=dict: req={}
    artifact=next((r['reply']['artifact'] for r in records if r['request'] and 'bake' in r['request'] and 'artifact' in r['reply']),None)
    data=dict(expected=records[0]['reply']['view']['revision'] if records else None,artifact=artifact,request=req)
    t=time.monotonic()
    with tempfile.TemporaryFile() as out, tempfile.TemporaryFile() as src:
        src.write(json.dumps(data).encode())
        src.seek(0)
        p=subprocess.Popen(['node',desk],cwd=root,stdin=src,stdout=out)
        _,status,rss=os.wait4(p.pid,0)
        p.returncode=os.waitstatus_to_exitcode(status)
        out.seek(0)
        raw=out.read()
    reply=json.loads(raw) if p.returncode==0 and raw else dict(error='Failed operation')
    sealed=False
    if req=={'finish':True} and reply.get('artifact'):
        verified={r['reply']['verified']['device'] for r in records if 'verified' in r['reply'] and r['reply']['artifact']==artifact}
        if verified!={'desktop','touch'}:reply=dict(error='Check both interfaces before finishing.')
        else:sealed=True
    wire=json.dumps(reply,separators=(',',':'),ensure_ascii=False)
    records.append(dict(request=req,reply=reply,bytes=len(wire.encode()),ms=round((time.monotonic()-t)*1000),peakKiB=rss.ru_maxrss,sealed=sealed))
    tmp=log.with_suffix('.tmp')
    tmp.write_text(json.dumps(records,indent=2,ensure_ascii=False)+'\n')
    tmp.replace(log)
    print(wire)
