"""Run both C17 controls in copies. No source archive edits or tolerance changes."""
from pathlib import Path
import shutil, subprocess, sys, json
here=Path(__file__).resolve().parent
root,out=map(lambda p:Path(p).resolve(),sys.argv[1:3])
before,after=out/'base',out/'fixed'
for d in [before,after]:
    shutil.copytree(root,d)
for name in ['math','skin','pelvic-bridge','mesh','articulation','proportions','common']:
    shutil.copyfile(here.parents[2]/'world/motion'/(name+'.mjs'),after/'shrine'/(name+'.mjs'))
for d,expected in [(before,[True,False,True,False]),(after,[True]*4)]:
    results=subprocess.check_output([sys.executable,here.parent/'02/hands.py',d],text=True)
    (out/(d.name+'.json')).write_text(results)
    assert [row['passed'] for row in json.loads(results)]==expected
subprocess.run(['npm','test'],cwd=after,check=True)
subprocess.run([sys.executable,'wind/pack.py'],cwd=after,check=True)
