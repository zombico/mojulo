"""Prepare independent, equally charged seats at the same 100-period snapshot."""
from pathlib import Path
import json,shutil,sys,subprocess
source,dest=map(lambda x:Path(x).resolve(),sys.argv[1:3])
dest.mkdir()
for name in ['config.json','MCP.txt','CLI.txt','seed.json','meter.mjs']:
    shutil.copyfile(source/name,dest/name)
# Existing painting receipts refer to absolute, immutable asset locations.
# Keep that asset namespace. Rebuild the work directory without pilot saves.
runner=(source/'visit.py').read_text().replace("str(studio/'art')",repr(str(source/'studio/art')))
(dest/'visit.py').write_text(runner)
seed=json.loads((dest/'seed.json').read_text())
refs={r for h in seed.values() for r in h['refs']+h['neighbours']}
assert len(refs)==1612
store,=list((source/'studio/work-v1').iterdir())
target=dest/'studio/work-v1'/store.name
target.mkdir(parents=True)
for p in store.iterdir():
    if p.name in refs or p.name.startswith(('close_','reason_')):shutil.copyfile(p,target/p.name)
# Build before measuring lookups, as in the first studio.
kit=Path(json.loads((dest/'config.json').read_text())['install'])
subprocess.run(['node','--input-type=module','-e',"""
import {discover} from './lib/machine/relevance.mjs';
const r=await discover(process.argv[1],{find:'Untitled'},'design_game');
if(r.choices?.length!==5)throw Error('Unexpected studio');
""",target],cwd=kit,check=True)
cases=json.loads((source/'cases.json').read_text())
chosen={k:v for k,v in cases.items() if v[1] in ['safe','conflict','explain']}
(dest/'cases.json').write_text(json.dumps(chosen))
for slot in chosen:
    src=source/slot
    d=dest/slot
    d.mkdir()
    for name in ['brief.txt','intro1.txt','intro2.txt','intro3.txt']:
        shutil.copyfile(src/name,d/name)
    for n in range(1,5):
        for name in [f'reply{n}.txt',f'opens{n}.jsonl']:shutil.copyfile(src/name,d/name)
    (d/'log.json').write_text(json.dumps(json.loads((src/'log.json').read_text())[:4]))
    assert (d/'intro3.txt').read_bytes()==subprocess.check_output([sys.executable,dest/'visit.py',slot])
