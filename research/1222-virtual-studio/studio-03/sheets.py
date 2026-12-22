import json
from PIL import Image,ImageFont,ImageDraw
from pathlib import Path as P
def font(n):return ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',n)
W=2016
im=Image.new('RGB',(W,1040),'#101719');d=ImageDraw.Draw(im)
d.text((36,22),'MOJULO     /     STUDIO BIBLE   03                                      AFTER THE FOUNDERS',font=font(26),fill='#ebc28c')
for row,(g,order) in enumerate([('one','abc'),('two','cab')]):
 for i,k in enumerate(order):
  p=P(g)/k
  x=36+i*654;y=88+row*472
  im.paste(Image.open(p/'frame0.png').convert('RGB').resize((636,358),Image.Resampling.LANCZOS),(x,y))
  d.text((x,y+378),'ABCXYZ'[row*3+i]+'   /   '+(p/'title.txt').read_text().strip(),font=font(23),fill='#ebeadc')
im.save('After-the-Founders.jpg',quality=96)
