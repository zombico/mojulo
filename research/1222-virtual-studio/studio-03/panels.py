from PIL import Image
from pathlib import Path as P
from shutil import copyfile
import json
for reader,(f,g) in dict(visual=('bca','cab'),play=('cab','cba'),combined=('acb','bca')).items():
 folder=P(reader);folder.mkdir(exist_ok=True)
 for gen,order in [('one',f),('two',g)]:
  for n,k in enumerate(order,1):
   src=P(gen)/k
   tag=folder/((str(n) if gen=='one' else 'XYZ'[n-1]))
   if reader!='play':
    im=Image.new('RGB',(760,860),'#141519')
    for idx in [0,2]:
     im.paste(Image.open(src/f'frame{idx}.png').convert('RGB').resize((760,428),Image.Resampling.LANCZOS),(0,idx//2*432))
    im.save(str(tag)+'.jpg',quality=96)
   if reader!='visual':copyfile(src/'walk.txt',str(tag)+'.txt')
