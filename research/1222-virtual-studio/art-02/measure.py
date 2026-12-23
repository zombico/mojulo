from PIL import Image
import numpy as np, csv,json
from scipy.ndimage import gaussian_filter
tags=np.fromfile('pine/tags.bin','uint8').reshape(900,1440)
with open('detail.csv','w') as o:
 w=csv.writer(o);w.writerow(['treatment','intention','surface','mean_luma','mean_abs_residual_sigma2'])
 for d,k in zip(['salt','reed','pine'],'ABC'):
  for treatment,path in [('01','ref/old'+k+'.png'),('02',d+'/art.png')]:
   y=np.array(Image.open(path).convert('L'),float);r=abs(y-gaussian_filter(y,2))
   for i,n in enumerate(json.load(open('pine/names.json'))):
    m=tags==i
    if m.sum()>500:w.writerow([treatment,k,n,round(y[m].mean(),2),round(r[m].mean(),2)])
