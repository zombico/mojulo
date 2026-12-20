"""Use the earlier study's seam measure after selection, never for ranking."""
from desk import tags,Path,json,key
from PIL import Image
import numpy as np
s=json.loads(Path(__file__).with_name('session.json').read_text())
owner=np.fromfile('cut.owner','uint8').reshape(540,960)
water=owner==tags.index('river')
y=np.where(water)[0].min()
x=np.where(water[y])[0]
def assess(name,path):
    if path.exists():
        im=np.asarray(Image.open(path))@np.array([.28,.58,.14])
        print(name,round(np.abs(im[y,x]-im[y-1,x]).mean(),2))
assess('4C',Path('review4c/d/cut-2.webp'))
for name,p in s['plans'].items():
    assess(name,Path('replay4d')/(key('cut2',p['plan'])+'.webp'))
print('Selected',s['selected'])
