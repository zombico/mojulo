from pathlib import Path as P
from PIL import Image
orders={'images':('bca','oak elm bay ash'),'play':('cab','bay ash oak elm'),'combined':('acb','elm oak ash bay')}
for name,(old,new) in orders.items():
 folder=P(name);folder.mkdir(exist_ok=True)
 for tag,paths in list(zip("ABC",[[P('prior')/g/a for g in ['one','two']] for a in old]))+list(zip('1234',[[P(p)] for p in new.split()])):
  if name!='play':
   im=Image.new('RGB',(992,280*len(paths)),'#191919')
   for y,p in enumerate(paths):
    for x,i in enumerate([0,2]): im.paste(Image.open(p/f'frame{i}.png').convert('RGB').resize((492,277),Image.Resampling.LANCZOS),(x*496,y*280))
   im.save(folder/(tag+'.jpg'),quality=95)
  if name!='images':(folder/(tag+'.txt')).write_text('\n\nNEXT GAME\n\n'.join((p/'walk.txt').read_text() for p in paths))
