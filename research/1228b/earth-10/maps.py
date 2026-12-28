import numpy as np,io,base64,json
from PIL import Image
from scipy.ndimage import label
p=[]
for name in ['old','new','high']:
 a=np.fromfile(('new' if name=='high' else name)+'.bin','f').reshape(769,769,7)
 z,s,d,r,b,g,e=a.transpose(2,0,1)
 if name=='high':
  level=np.loadtxt('course.csv',delimiter=',',skiprows=1)[:,3]+1.15
  ids,_=label(z<level[:,None],np.ones((3,3)))
  s=np.where(np.isin(ids,np.unique(ids[s>0])),level[:,None],-999)
 y,x=np.gradient(z)
 light=np.clip((.77+x*.36+y*.47)/np.sqrt(1+x*x+y*y),.17,1.2)
 def mix(u,v,t):return u*(1-t[...,None])+v*t[...,None]
 color=mix(np.array([202,171,120]),np.array([39,91,57]),np.clip(g*1.45,0,1))
 color=mix(color,np.array([212,174,113]),b)
 color*=light[:,:,None]+.24
 water=mix(np.array([124,207,194]),np.array([11,74,94]),np.clip((s-z)/3,0,1))
 color=np.where((s>0)[:,:,None],water,color)
 mem=io.BytesIO();Image.fromarray(np.clip(color,0,255).astype('uint8')).save(mem,'WEBP',quality=93)
 p.append(dict(img='data:image/webp;base64,'+base64.b64encode(mem.getvalue()).decode(),h=z[384].round(3).astype('float64').round(3).tolist(),s=s[384].astype('float64').round(3).tolist(),wet=int((s>0).sum())))
open('Earth-10-Fieldbook.html','w').write(open('field.html').read().replace('MAP_DATA',json.dumps(p)))
