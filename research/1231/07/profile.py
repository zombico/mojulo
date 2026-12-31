"""Sample total resident memory of the build and its descendants, including the compiler."""
import sys,time,subprocess,psutil,json
from pathlib import Path
root,out=map(Path,sys.argv[1:])
out.mkdir(exist_ok=True)
phase=out/'phase'
assert not phase.exists()
peak={}
children={}
with (out/'run.jsonl').open('w') as log:
    p=subprocess.Popen(['node',Path(__file__).with_name('run.mjs'),root,out],stdout=log)
    parent=psutil.Process(p.pid)
    while p.poll() is None:
        name=phase.read_text() if phase.exists() else 'startup'
        if not name:continue
        rss=0
        try:
            for proc in [parent]+parent.children(recursive=True):
                try:
                    rss+=proc.memory_info().rss
                    if proc.pid not in children:
                        children[proc.pid]=(name,any(s.endswith('/stage-compiler.mjs') for s in proc.cmdline()))
                except psutil.NoSuchProcess:pass
        except psutil.NoSuchProcess:pass
        peak[name]=max(peak.get(name,0),rss)
        time.sleep(.02)
    assert p.returncode==0,p.returncode
rows=[json.loads(s) for s in (out/'run.jsonl').read_text().splitlines()]
for row in rows[:-1]:
    name=row['name']
    row['sampledPeakMiB']=round(peak[name]/2**20,1) if name in peak else None
    row['compilerProcesses']=sum(1 for phase,isCompiler in children.values() if phase==name and isCompiler)
(out/'measurements.json').write_text(json.dumps(rows,indent=2)+'\n')
