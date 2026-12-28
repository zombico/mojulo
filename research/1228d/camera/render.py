"""Render a director's plan via the Survey inspection camera in an empty output directory."""
from pathlib import Path
import json, os, subprocess, sys

here=Path(__file__).resolve().parent
plan=sys.argv[1]
assert plan in list('ABCDEF')
frames=json.loads(subprocess.check_output([
    'node','--input-type=module','-e',
    "import {sample} from './sample.mjs'; console.log(JSON.stringify(sample(process.argv[1])))",plan
],cwd=here))
spent=json.loads((here/'spent.json').read_text())['ABCDEF'.index(plan)]
indices=[int(s) for s in sys.argv[2:]] or list(range(len(frames)))
assert all(0<=i<42 for i in indices)
if any(Path.cwd().iterdir()):
    raise SystemExit('Start in an empty output directory')
sys.path.insert(0,str(here.parent/'shot'))
sys.argv=['full.py','0','preview']
sys.dont_write_bytecode=True
import full as host
host.root=Path(plan)
host.root.mkdir()
Path('shot.js').write_text((here/'stage.js').read_text()+"""
try {
  for(const [i,frame] of await (await fetch('/job')).json()){
    const {img,...row}=window.take(frame)
    await fetch(location.pathname,{method:'POST',body:JSON.stringify({i,row,img})})
    if(i%4===0)window.gc?.()
  }
  await fetch(location.pathname,{method:'POST',body:'{"done":true}'})
} catch(e) {
  await fetch(location.pathname,{method:'POST',body:JSON.stringify({error:String(e)})})
}
""")
host.prepare()
if not host.capture([[i,frames[i]] for i in indices]):
    raise RuntimeError('Camera capture failed')
for i in indices:
    row=json.loads((host.root/f'{i:03}.json').read_text())
    assert [row[k] for k in ['t','a','cut','n']]==frames[i]
    assert row['report']['spent']<=row['n'] and row['tri']>0
    print(plan,i,'pages',row['report']['spent'],'recorded',spent[i])
