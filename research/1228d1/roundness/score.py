import numpy as np,json,csv
from PIL import Image
rows=list(csv.reader(open('counts.csv')))
result=[]
for i in range(3):
 frames=[np.array(Image.open(f'{i}{j}.ppm'),dtype='float32') for j in range(4)]
 vals=[np.mean((im-frames[3])**2,dtype='float64') for im in frames[:3]]
 rec=dict(distance_m=[1.6,3.3,8.7][i],sides=int(rows[4*i+2][3]),triangles=int(rows[4*i+2][4]),original=vals[0],flat=vals[1],smooth=vals[2])
 print(rec)
 result.append(rec)
open('errors.json','w').write(json.dumps(result,indent=2))
ref=np.asarray(Image.open('03.ppm'),dtype=float)
test=[float(np.mean((np.asarray(Image.open(f'0{j}.ppm'),dtype=float)-ref)**2)) for j in (4,5)]
print('28 sides, near',test)
open('near.json','w').write(json.dumps(dict(flat=test[0],smooth=test[1]),indent=2))
