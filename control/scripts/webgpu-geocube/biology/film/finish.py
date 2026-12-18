from branding import show_watermark
from PIL import Image,ImageDraw,ImageFont
import numpy as np
import sys,json,subprocess as sp
from pathlib import Path
from functools import lru_cache
cut=json.load(open('cut.json'))
fps=cut['fps']
lang=sys.argv[2] if len(sys.argv)>2 else 'en'
titles=json.load(open('titles.json'))
W,H=1280,720
root=Path('/usr/share/fonts/truetype/artifacts')
fonts=['dm-sans/DMSans_400Regular','dm-mono/DMMono_400Regular','cormorant-garamond/CormorantGaramond_400Regular','cormorant-garamond/CormorantGaramond_400Regular_Italic']
@lru_cache(None)
def font(f,size):
 p=root/(fonts[f]+'.ttf')
 return ImageFont.truetype(str(p) if p.exists() else ['DejaVuSans.ttf','DejaVuSansMono.ttf','DejaVuSerif.ttf','DejaVuSerif-Italic.ttf'][f],size)
cream='#fff3da';mint='#91f3e9';gold='#ffc38d'
@lru_cache(20)
def overlay(i):
 a=Image.new('RGBA',(W,H))
 y,x=np.mgrid[:H,:W]
 shade=(.72*np.clip(1-x/655,0,1)**1.4+.78*np.clip((y-507)/201,0,1)+.15*(y/360-1)**2)
 if i==5:shade=.65+.25*np.clip((y-475)/245,0,1)
 a.paste((7,10,27,255),mask=Image.fromarray(np.uint8(255*np.clip(shade,0,.96))))
 d=ImageDraw.Draw(a)
 def txt(x,y,s,f=0,n=24,col=cream,anchor='lm'):
  if lang!='en' and s in titles:s=titles[s][['fr','es'].index(lang)]
  limit=1140 if anchor!='lm' else 485
  while font(f,n).getlength(s)>limit:n-=1
  d.text((x,y),s,font=font(f,n),fill=col,anchor=anchor)
 if i<5:
  txt(65,58,['01   /   THE LUNG','02   /   CUTAWAY','03   /   GAS EXCHANGE','04   /   IN TRANSIT','05   /   MUSCLE'][i],1,18,mint)
  d.line((65,86,128,86),mint,2)
 if i==0:
  txt(62,258,'The',3,84)
  txt(58,357,'Crossing',2,119)
  txt(68,462,'The journey of oxygen',0,26,gold)
 if i==1:
  txt(60,257,'Alveolus',2,84)
  txt(65,335,'Air inside',0,26,mint)
  txt(65,379,'Blood in the surrounding',0,24)
  txt(65,414,'capillaries',0,24)
 if i==2:
  for y,s,k in [(182,'AIR SAC','12 kPa'),(451,'BLOOD','6 kPa')]:
   txt(66,y,s,1,18,mint);txt(62,y+60,k,2,65)
  txt(1210,113,'OXYGEN PARTIAL PRESSURE  /  MODEL',1,16,cream,'rm')
  txt(1210,435,'Net movement ↓',0,25,mint,'rm')
 if i==3:
  txt(62,291,'Hemoglobin',2,74)
  txt(65,361,'Oxygen carrier in red cells',0,23)
  txt(65,434,'SONIFICATION   ·   One chime per half unit of oxygen entering blood.',0,20,mint)
 if i==4:
  txt(62,240,'Delivery',2,80)
  txt(65,319,'Blood',0,25,mint)
  txt(65,504,'Muscle tissue',0,25,gold)
 if i==5:
  txt(640,123,'T R Y   T H E   E X P E R I M E N T',1,19,mint,'mm')
  txt(640,214,'Twice the surface area.',2,77,cream,'mm')
  txt(640,302,'Twice the transfer rate?',3,77,cream,'mm')
  txt(640,406,'Keep pressure and wall thickness fixed.',0,25,cream,'mm')
  txt(640,464,'Journey of a Breath   /   Gas exchange',1,18,mint,'mm')
  txt(640,508,'Authored by Astra   ·   Research initiated and approved by Mojulo’s creator',0,17,cream,'mm')
 return a
# Composite after fades so the export keeps its credit on every frame.
def make_watermark():
 mark=Image.new('RGBA',(143,23))
 pen=ImageDraw.Draw(mark)
 pen.text((141,11),'Made with Mojulo',font=font(0,16),fill=(255,255,255,125),anchor='rm')
 return mark
watermark=make_watermark() if show_watermark(cut) else None
def draw(frame):
 t=frame/fps
 i=max(j for j,s in enumerate(cut['shots']) if s['at']<=t)
 img=Image.open(Path(sys.argv[1])/('%04d.jpg'%frame)).convert('RGB')
 layer=overlay(i);img.paste(layer,mask=layer.getchannel('A'))
 dist=min(abs(t-q) for q in [s['at'] for s in cut['shots']]+[cut['seconds']])
 fade=min(1,dist/(.65 if t<1 or t>44 else .26))
 if fade<1:img=Image.blend(Image.new('RGB',img.size,(8,11,24)),img,fade)
 if watermark is not None:img.paste(watermark,(W-watermark.width-22,H-watermark.height-12),watermark)
 return img
if 'check' in sys.argv:
 for i in [48,192,348,552,792,1032]:draw(i).save('/tmp/view%d.jpg'%i,quality=94)
else:
 p=sp.Popen(['ffmpeg','-loglevel','error','-y','-f','rawvideo','-s','1280x720','-pix_fmt','rgb24','-r',str(fps),'-i','-','-c:v','libx264','-threads','4','-preset','veryfast','-crf','17','-pix_fmt','yuv420p',f'picture-{lang}.mp4'],stdin=sp.PIPE)
 for i in range(fps*cut['seconds']):p.stdin.write(draw(i).tobytes())
 p.stdin.close()
 if p.wait():raise RuntimeError('video encoding failed')
