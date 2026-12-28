import numpy as np,sqlite3,json,math,subprocess,io,base64
from PIL import Image,ImageDraw,ImageFont
m=json.load(open('address.json'))
span=m['atlas']['span'];x,y=m['bank'];u=.5+x/span;v=.5-y/span
route=np.array(json.loads(sqlite3.connect('tree.sqlite').execute("select payload from earth09 where id='river'").fetchone()[0])['route'])
imgs=[Image.frombytes('RGB',(512,512),open(f'tiles/{j}.rgb','rb').read()) for j in range(26)]
for j in range(6):
 w=span/2**j
 pts=[(float(a),float(b)) for a,b in zip((u+(route[:,0]-x)/w)*512,(v-(route[:,1]-y)/w)*512)]
 d=ImageDraw.Draw(imgs[j],'RGBA')
 d.line(pts,(11,51,52,200),width=4);d.line(pts,(119,232,218,235),width=2)
def b64(im):
 s=io.BytesIO();im.save(s,'WEBP',quality=87);return 'data:image/webp;base64,'+base64.b64encode(s.getvalue()).decode()
json.dump(list(map(b64,imgs)),open('images.json','w'))
def fmt(w):
 for a,l in [(1000,'km'),(1,'m'),(.01,'cm'),(.001,'mm')]:
  if w>=a:return ('%.3g'%(w/a))+' '+l
def view(z,size=720,freeze=False):
 def one(j):
  a=512*2**(j-z)
  return imgs[j].transform((size,size),Image.Transform.AFFINE,(a/size,0,u*(512-a),0,a/size,v*(512-a)),Image.Resampling.BICUBIC)
 if freeze:return one(min(12,math.floor(z)))
 j=int(z);r=z-j
 if r<.002:return one(j)
 first=one(j);nextimg=one(j+1)
 a=2**(r-1);Y,X=np.ogrid[:size,:size]
 edge=np.minimum(np.minimum(X-size*u*(1-a),size*(u+(1-u)*a)-X),np.minimum(Y-size*v*(1-a),size*(v+(1-v)*a)-Y))
 mask=Image.fromarray((np.clip((edge+1)/max(1,65*(1-r)),0,1)*255*r).astype('uint8'))
 return Image.composite(nextimg,first,mask)
fonts={}
def F(n,b=False):
 if (n,b) not in fonts:fonts[n,b]=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans'+('-Bold' if b else '')+'.ttf',n)
 return fonts[n,b]
gold='#F0C780';white='#F4F2E9';muted='#9DAFA9';bg='#102125';teal='#83D6C7'
stages=[(0,'The watershed','A mountain range, a river and a coast.','The bright line traces the atlas channel.'),(4,'The lower course','The same channel enters a finer grid.','The bank stays under the reticle.'),(8,'The bend','Here the river is 97.96 metres wide.','The atlas supplies the water boundary.'),(12,'The bank','The small inset stops at a 68 m view.','The large view adds finer relief.'),(16,'The strand','Gravel size and colour are simulated.','The wet edge still comes from the atlas.'),(21,'The grains','The bank is one millimetre inland.','Individual grains use a local seed.')]
def make(z,back=False):
 im=Image.new('RGB',(1280,720),bg);im.paste(view(z));d=ImageDraw.Draw(im)
 def label(x,y,s,n,c=white,b=False):d.text((x,y),s,font=F(n,b),fill=c)
 def mark(x,y):
  for r,col,w in [(13,'#182322',4),(13,'#fff4d4',2),(3,gold,3)]:d.ellipse((x-r,y-r,x+r,y+r),outline=col,width=w)
 mark(u*720,v*720)
 label(760,36,'EARTH 09     /     FIELD STUDY',16,gold,True)
 label(760,85,'Anatomy of a watershed',34,white,True)
 label(760,151,'RETURN   /   VIEW WIDTH' if back else 'DESCENT   /   VIEW WIDTH',15,muted,True)
 label(756,172,fmt(span/2**z),54,teal,True)
 d.line((760,255,1230,255),fill='#486363',width=3);d.line((760,255,760+470*z/25,255),fill=gold,width=4)
 stage=[e for e in stages if e[0]<=z][-1]
 label(760,284,stage[1],28,white,True)
 for j,s in enumerate(stage[2:]):label(760,330+30*j,s,20)
 if z<12:
  im.paste(imgs[0].resize((220,220)),(760,431));mark(760+u*220,431+v*220)
  label(1000,434,'ATLAS LOCATOR',15,gold,True)
  for j,s in enumerate(['2,167 river points','1,422 m to sea level','0 uphill segments']):label(1000,481+j*37,s,18)
 else:
  im.paste(view(z,220,True),(760,431))
  label(1000,434,'ZOOM ONLY',15,gold,True)
  for j,s in enumerate(['Same coordinates','Frozen 68 m tile','No new samples']):label(1000,481+j*37,s,18)
 label(760,675,'BANK  /  28A6B1B3      •      REACH 1555      •      NORTH UP',14,muted,True)
 return im
for j in [0,8,13,20,25]:make(j).save('shot%d.jpg'%j,quality=94)
p=subprocess.Popen('ffmpeg -loglevel error -y -f rawvideo -pix_fmt rgb24 -s 1280x720 -framerate 30 -i - -c:v libx264 -threads 4 -preset veryfast -crf 16 -pix_fmt yuv420p -movflags +faststart Earth-09-Watershed.mp4'.split(),stdin=subprocess.PIPE)
for i in range(1020):
 s=min(1,max(0,(i-30)/645 if i<720 else (990-i)/270))
 z=25*(s-.56*math.sin(2*math.pi*s)/(2*math.pi))
 p.stdin.write(make(z,i>=720).tobytes())
p.stdin.close();assert p.wait()==0
