from pathlib import Path
import json,numpy as np
from PIL import Image
root=Path('final')
def values(path):
 a=np.asarray(Image.open(path).convert('RGB'),dtype=np.float32)
 y=a[:,:,0]*.2126+a[:,:,1]*.7152+a[:,:,2]*.0722
 return np.array([c.mean() for rows in np.array_split(y,9) for c in np.array_split(rows,16)]),np.percentile(y,[10,50,90])
ref,refp=values(root.parent/'reference.png')
stats={'Reference':{'luma':refp.round(2).tolist()}}
for m,name in [(5,'D10'),(6,'Materials'),(0,'D13')]:
 grid,levels=values(root/f'Cargo-0-4-{m}-0.png')
 stats[name]={'luma':levels.round(2).tolist(),'meanAbsoluteCellDifference':round(float(np.abs(grid-ref).mean()),2)}
print(stats)
(root/'value-study.json').write_text(json.dumps(stats,indent=2))
