"""Inspect low-angle marker contrast on the two recorded chase plates."""
from PIL import Image
from pathlib import Path
import numpy as np
import sys
# Fixed crops of the near pad at 960 by 540. The two views have different poses.
for i,box in [(5,(184,260,348,300)),(12,(219,250,359,294))]:
 def pixels(folder):
  image=Image.open(Path(folder)/('%03d.jpg'%i))
  assert image.size==(960,540)
  return np.asarray(image.crop(box),dtype=float)
 source=pixels(sys.argv[1])
 r,g,b=source.transpose(2,0,1)
 marks=(r>160)&(g>135)&(g-b>72)&(r-g<85)
 # Compare the same bright centres and neighbouring ring pixels in every case.
 def grow(mask,radius):
  w=np.pad(mask,radius)
  return np.logical_or.reduce([w[radius+dy:radius+dy+mask.shape[0],radius+dx:radius+dx+mask.shape[1]]
    for dx in range(-radius,radius+1) for dy in range(-radius,radius+1) if dx*dx+dy*dy<=radius**2])
 surround=grow(marks,5)&~grow(marks,2)
 assert marks.sum()>30
 for folder in sys.argv[1:]:
  luma=pixels(folder)@np.array([.2126,.7152,.0722])
  print(i,folder,marks.sum(),surround.sum(),round(luma[marks].mean()-luma[surround].mean(),2))
