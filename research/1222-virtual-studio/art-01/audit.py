from PIL import Image
import numpy as np,json,csv
from scipy.ndimage import gaussian_filter
with open('detail.csv','w') as out:
 w=csv.writer(out);w.writerow(['scene','plate','surface','pixels','mean_luma','mean_abs_residual_sigma2'])
 for site,paths in [('bridge',[x+'/art.png' for x in 'ABC']),('hill',['next/art'+x+'.png' for x in '231'])]:
  ids=np.fromfile(site+'/tags.bin','uint8').reshape(900,1440)
  for letter,p in zip('0ABC',[site+'/base.png']+paths):
   y=np.array(Image.open(p).convert('L'),float);r=abs(y-gaussian_filter(y,2))
   for i,n in enumerate(json.load(open(site+'/names.json'))):
    m=ids==i
    if m.sum()>500:w.writerow([site,letter,n,m.sum(),round(y[m].mean(),2),round(r[m].mean(),2)])
