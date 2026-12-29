from PIL import Image
import numpy as np,subprocess as sp,os,json,sys
from pathlib import Path
os.environ['OMP_NUM_THREADS']='5'
names=['Square','Postbox','Hydrant','Bench','Balcony','Letter slot']
def render(key,modes,width,spp):
 path=Path('work',f'{key}-{modes}-{width}-{spp}.ppm')
 path.parent.mkdir(exist_ok=True)
 if not path.exists():sp.run(['./hall',modes,key[0],key[1],str(width),str(spp),path],check=True)
 with Image.open(path) as im:return np.asarray(im,dtype='f4')
def mse(a,b):return float(np.mean((a-b)**2,dtype='f8'))
if __name__=='__main__':
 data={}
 for line in sp.check_output(['./cost']).decode().splitlines():
  key,*rows=line.split()
  data[key]=list(map(int,rows))
 cases={}
 for i,name in enumerate(names):
  for light in [0,1]:
   k=str(i)+str(light)
   def small(order):return render(k,order,256,4)
   ref=small('22222')
   rows=[[mse(small('2'*j+str(t)+'2'*(4-j)),ref) for t in range(2)]+[0] for j in range(5)]
   cases[k]=dict(label=name,losses=rows)
 Path('probes.json').write_text(json.dumps(dict(costs=data,cases=cases),indent=1))
