import numpy as np,json,collections
d=json.load(open('scene.json'));b=open('scene.bin','rb').read()
verts=np.frombuffer(b,dtype='f4',count=d['vertexBytes']//4).reshape(-1,7)
idx=np.frombuffer(b,dtype='u4',count=d['indexBytes']//4,offset=d['vertexBytes'])
inst=np.frombuffer(b,dtype='f4',offset=d['vertexBytes']+d['indexBytes']).reshape(-1,3,4)
def get(i):
 m=d['meshes'][i];j=m['baseVertex'];v=verts[j:j+m['vertices'],:3];ids=idx[m['firstIndex']:m['firstIndex']+m['indexCount']]
 return v,ids
if __name__=='__main__':
 print(d['cameras'],inst[:2]);print(len(d['meshes']),len(d['draws']))
 for j,r in enumerate(d['draws']):
  i=r['mesh'];m=d['meshes'][i];v,ids=get(i)
  if j<34 or r['count']>15 or 'tower' in m['name']:
   print(j,i,m['material'],m['name'][:52],r['count'],len(ids)//3,np.round(v.min(0),1),np.round(v.max(0),1),ids.min(),ids.max())
