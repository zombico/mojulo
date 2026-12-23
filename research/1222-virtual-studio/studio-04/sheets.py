from PIL import Image,ImageFont,ImageDraw
from pathlib import Path as P
def f(n):return ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',n)
im=Image.new('RGB',(1824,1260),'#191619');d=ImageDraw.Draw(im)
d.text((36,26),'MOJULO     /     STUDIO BIBLE 04                                     HOUSE LIGHTS      •      FOUR PREMIERES',font=f(28),fill='#efbd81')
for i,p in enumerate(map(P,['elm','ash','oak','bay'])):
 x=36+i%2*886;y=100+i//2*578
 im.paste(Image.open(p/'frame0.png').convert('RGB').resize((866,487),Image.Resampling.LANCZOS),(x,y))
 d.text((x,y+506),f'0{i+1}    /    '+(p/'title.txt').read_text().strip(),font=f(28),fill='#f5e9d9')
im.save('House-Lights.jpg',quality=96)
