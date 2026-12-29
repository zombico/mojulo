"""Create unlabeled sheets in three rotations from the matched stills."""
from pathlib import Path
import subprocess,sys
root=Path(sys.argv[1])
arms=['slate','old','iron','ochre']
for i in range(3):
 d=root/('judge'+str(i+1))
 d.mkdir(exist_ok=True)
 order=arms[i:]+arms[:i]
 for j,shots in enumerate([[0,1,2],[3,4,10],[5,9,11],[6,7,8]]):
  paths=[root/'test'/a/f'{n:03d}.jpg' for n in shots for a in order]
  subprocess.run(['montage',*paths,'-tile','4x','-geometry','480x270+2+2','-background','#181718','-quality','96',d/f'{j+1}.jpg'],check=True)
