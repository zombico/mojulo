import numpy as np,runpy,hashlib,sys,json
from pathlib import Path
def apply(arm):
 folder=Path(arm);src=folder/'choice.py'
 assert src.stat().st_size<=12000
 f=runpy.run_path(str(src))['edit']
 r={'arm':arm,'sourceBytes':src.stat().st_size,'sha256':hashlib.sha256(src.read_bytes()).hexdigest()}
 added=removed=0
 for name in ['camera','loft']:
  data=np.fromfile('brief/'+name+'.bin',dtype='<f4').reshape(-1,10)
  data.flags.writeable=False
  keys=Path('brief/'+name+'.keys').read_text().splitlines()
  dropped,new=f(name,data,keys)
  ids=np.asarray(dropped,dtype=int).reshape(-1)
  assert np.all(ids>=0) and np.all(ids<len(data)) and len(set(ids))==len(ids)
  t=np.asarray(new,dtype='<f4').reshape(-1,10)
  m=t[:,-1]
  assert np.all(np.isfinite(t)) and np.all(m>=0) and np.all(m<len(keys)) and np.all(m==m.astype(int))
  p=t[:,:9].reshape(-1,3,3)
  area=np.linalg.norm(np.cross(p[:,1]-p[:,0],p[:,2]-p[:,0]),axis=1)/2
  keep=np.delete(data,ids,axis=0);out=np.vstack([keep,t])
  added+=len(t);removed+=len(ids)
  r[name]={'old':len(data),'removed':len(ids),'added':len(t),'new':len(out),'degenerate':int(np.sum(area<1e-10)),'extents':[p.min((0,1)).tolist(),p.max((0,1)).tolist()] if len(t) else [],'materials':{keys[int(a)]:int(np.sum(m==a)) for a in np.unique(m)},'digest':hashlib.sha256(out.tobytes()).hexdigest()}
  out.tofile(folder/(name+'.bin'))
 assert added<=2400 and removed<=2400
 r.update(added=added,removed=removed)
 (folder/'audit.json').write_text(json.dumps(r,indent=2))
 print(arm,added,removed,r['camera']['degenerate'],r['loft']['degenerate'])
for a in sys.argv[1:]:apply(a)
