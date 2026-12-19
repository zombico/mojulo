"""Run from the G01 scripts directory in a Mojulo copy with the shared rayQuad export."""
from pathlib import Path
import hashlib,sys,zipfile,shutil
home=Path(__file__).resolve().parent
frozen=Path(sys.argv[1]).resolve()
dest=Path(sys.argv[2]).resolve()
with zipfile.ZipFile(frozen) as z:
 checks=(home/'FREEZE.sha256').read_text()
 if z.read('SHA256SUMS').decode()!=checks:raise ValueError('Unexpected specimen')
 for line in checks.splitlines():
  digest,name=line.split()
  if hashlib.sha256(z.read(name)).hexdigest()!=digest:raise ValueError(name)
 dest.mkdir(parents=True,exist_ok=False)
 z.extract('Sky-S02C.zip',dest)
with zipfile.ZipFile(dest/'Sky-S02C.zip') as z:z.extractall(dest)
for f in home.iterdir():
 if f.is_file() and f.name!='prepare.py':shutil.copy2(f,dest/f.name)
(dest/'replay').mkdir()
(dest/'records').mkdir()
for k in ['rupa/retention','rupa/matter','effects/light-diffusion-3d','polygonizer/vexar','polygonizer/house-light','strength/materials']:
 f=Path(k+'.js')
 (dest/'core'/f).parent.mkdir(parents=True,exist_ok=True)
 shutil.copy2(home.parent.parent/'lib/graph'/f,dest/'core'/f)
shutil.copy2(home.parent.parent.parent/'docs/Earth-G01.md',dest)
print(dest)
