"""Repeat C17's hand invariant with only joint reconstruction toggled in an isolated copy."""
import subprocess, sys, os, tempfile, json
from pathlib import Path
root=Path(sys.argv[1]).resolve()
source=(root/'wind/audit.mjs').read_text()
assert source.count('pose(f,m,a)')==1 and source.count('pose(form,m,b)')==1
assert 'assert(err<.001)' in source
assert 'pose(g,m,p,bridge=true,joints=true)' in (root/'shrine/mesh.mjs').read_text()
results=[]
for actor in ('ira','tavi'):
    for on in ('false','true'):
        # Keep the original assertion. Emit its measured value even when the child exits with an assertion.
        code=source.replace('pose(f,m,a)',f'pose(f,m,a,true,{on})').replace('pose(form,m,b)',f'pose(form,m,b,true,{on})')
        code=code.replace('assert(err<.001)',"console.log(JSON.stringify({err,count}));assert(err<.001)").replace("writeFileSync(dir+'arms.csv',rows.join('\\n')+'\\n')",'')
        with tempfile.NamedTemporaryFile(mode='w',dir=root/'wind',suffix='.mjs') as f:
            f.write(code);f.flush()
            p=subprocess.run(['node',f.name],cwd=root,env=dict(os.environ,ACTOR=actor),text=True,capture_output=True,timeout=180)
        if p.returncode and 'assert(err<.001)' not in p.stderr:raise RuntimeError(p.stderr[-500:])
        stats=json.loads(p.stdout.splitlines()[0])
        assert stats['count']>0 and (stats['err']<.001)==(p.returncode==0)
        results.append(dict(actor=actor,joints=on=='true',passed=p.returncode==0,**stats))
        print(results[-1],file=sys.stderr,flush=True)
print(json.dumps(results,indent=2))
