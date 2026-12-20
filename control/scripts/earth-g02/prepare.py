"""Prepare G02 beside the G01 scripts in the repository."""
import sys,subprocess,shutil
from pathlib import Path
here=Path(__file__).resolve().parent
out=Path(sys.argv[2]).resolve()
subprocess.run([sys.executable,here.parent/'earth-g01/prepare.py',sys.argv[1],out],check=True)
for f in here.iterdir():
 if f.is_file() and f.name!='prepare.py':shutil.copy2(f,out/f.name)
shutil.copy2(here.parents[1]/'lib/graph/rupa/fluid.js',out/'core/rupa/fluid.js')
shutil.copy2(here.parents[2]/'docs/Earth-G02.md',out)
