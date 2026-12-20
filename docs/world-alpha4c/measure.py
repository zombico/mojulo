"""Post-selection diagnostic at the top of the distant river in Cut."""
import numpy as np
from PIL import Image
from study import root,tags,build,validate

river=np.fromfile('cut.owner','uint8').reshape(540,960)==tags.index('river')
y=np.where(river)[0].min()
x=np.where(river[y])[0]
print('top row, sample size',y,len(x))
plans,_=build(2)
for key,plan in plans.items():
    pixels=np.asarray(Image.open(root/key/'cut-2.webp'))
    lum=pixels@np.array([.28,.58,.14])
    print(key,validate(plan),round(np.abs(lum[y,x]-lum[y-1,x]).mean(),2))
