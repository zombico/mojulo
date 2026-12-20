from PIL import Image,ImageDraw,ImageFont
im=Image.new('RGB',(2260,2750),'#141918')
d=ImageDraw.Draw(im)
f=lambda n:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',n)
d.text((46,36),'BELLWATER    /    3E.2',fill='#f3c58a',font=f(32))
for i,v in enumerate(['cut','market','span']):
 x=90+i*720
 d.text((x,114),['Gorge','Market','Bridge'][i],fill='#efeee7',font=f(32))
 for j,k in enumerate('ABCDEF'):
  y=180+j*423
  im.paste(Image.open(v+k+'.webp').resize((704,396),Image.Resampling.LANCZOS),(x,y))
  if i==0:d.text((28,y+175),k,font=f(39),fill='#f3c58a')
im.save('Bellwater-3E2.jpg',quality=95)
