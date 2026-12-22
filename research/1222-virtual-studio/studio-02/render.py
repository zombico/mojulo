from PIL import Image
import numpy as np,sys,json,pathlib
from scipy.ndimage import gaussian_filter
P=pathlib.Path
def render(code,w):
 h=w*5//8
 im=np.asarray(Image.open('source.png').convert('RGB').resize((w,h)),float)
 t=np.array(Image.fromarray(np.fromfile('tags.bin','B').reshape(900,1440)).resize((w,h),Image.Resampling.NEAREST))
 y,x=np.indices((h,w))*1440/w
 old=im.copy()
 def add(k,c):im[:]+=k[:,:,None]*np.array(c)
 def lamp(a,b):
  d=(x-a)**2+(y-b)**2
  add(np.exp(-d/6900)*.55+np.exp(-d/470)*.8+np.exp(-d/60)*1.6,[240,136,39])
  add((abs(x-a)<4)&(abs(y-b)<9),[255,254,189])
 l,r,m=code
 if l in '13':
  for a,b in [(449,348),(622,331),(803,339),(1040,374)]:lamp(a,b)
 if l in '23':
  for a,b in [(82,301),(194,268),(304,249),(393,235)]:lamp(a,b)
 grain=im[:,:,0]*.003+.44
 if r in '13':
  add((t==4)*(y<409+.00045*(x-660)**2)*grain,[65,47,18])
 if r in '23':
  add(((t==7)|((t==3)&(y>376)))*grain,[69,52,30])
 if r=='4':
  add(np.isin(t,[4,3,7])*grain,[14,49,56])
 if m=='1':add((t==10)*grain,[94,54,27])
 if m=='2':add(np.isin(t,[10,11])*grain,[42,72,69])
 if m=='3':add(np.isin(t,[10,11])*grain,[99,62,23])
 im=np.clip(im,0,255).astype('uint8')
 return Image.fromarray(im)
if __name__=='__main__':
 op,code,*comment=sys.argv[1:];comment=' '.join(comment)
 assert len(code)==3 and all(x in a for x,a in zip(code,['0123','01234','0123']))
 folder=P('log.jsonl');hist=[json.loads(s) for s in folder.read_text().splitlines()] if folder.exists() else []
 mode=P('mode').read_text().strip();phase=2 if P('change.txt').exists() else 1
 assert op in ['test','sample','keep'] and comment
 assert not any(a['phase']==phase and a['op']=='keep' for a in hist)
 assert (mode=='C' or op!='sample') and (mode!='C' or op!='test')
 if phase==2:assert code[0]=='0'
 prev=hist[-1]['code'] if hist else '000'
 if op=='test':assert sum(a!=b for a,b in zip(prev,code))==1,'change just one slot'
 if op=='keep' and mode!='C':assert code==prev
 if op=='keep' and mode=='C':assert any(a['code']==code and a['phase']==phase for a in hist)
 assert op=='keep' or sum(a['phase']==phase for a in hist)<6
 name=f'{len(hist)+1}-{op}-{code}.png'
 render(code,480 if op=='sample' else 1440).save(name)
 with folder.open('a') as f:f.write(json.dumps(dict(phase=phase,op=op,code=code,parent=prev,file=name,why=comment))+'\n')
 print(name)
