"""Collect Lagoona's figure records and fit the C17 cel appearance to the equipped skins."""
from pathlib import Path
from base64 import b64encode,b64decode
import json,gzip,sys,array
assert sys.byteorder=='little'
P=Path('demo/assets/figures')
motion=json.load(open('motion.json'))
files={'artesia':'hero-e5d7f465','road':'hero-sheathed-09019c47','carys':'folk-192d4de1-81b6a2c4','captain':'foe-captain-e1dfecc3','escort':'foe-grunt-d6d8adc5',
       'parade':'hero_parade-cc8a00ac','paradeRoad':'hero-sheathed_parade-acba74ce',
       'tide':'hero_tidewalker-4a0eb992','tideRoad':'hero-sheathed_tidewalker-18e405f5'}
def sample(points,r):
 for a,b in zip(points,points[1:]):
  if r<=b[0]:
   return a[-1]+(b[-1]-a[-1])*max(0,(r-a[0])/(b[0]-a[0]))
 return points[-1][-1]
def fit(v,j,w,bones):
 # Fade to the original socket at the hip, wrist, boot and both pauldrons.
 axes={}
 for i,b in enumerate(bones):
  for region,k,a,z in [('arm','upperArm',0,32),('arm','foreArm',32,76),('leg','thigh',-26,0),('leg','shank',0,53)]:
   if b['id'] in (k+'R',k+'L'):
    x,y,h=b['head'];dx,dy,dz=[l-q for l,q in zip(b['tail'],b['head'])]
    axes[i]=(region,a,z,x,y,h,dx,dy,dz)
 changed=0
 for n in range(len(v)//3):
  i=n*3
  X,Y,H=v[i:i+3];sx=sy=0
  for u in range(n*4,n*4+4):
   if not w[u] or j[u] not in axes:continue
   region,a,z,x,y,h,dx,dy,dz=axes[j[u]]
   t=max(0,min(1,(H-h)/dz))
   offsetX=X-x-t*dx;offsetY=Y-y-t*dy
   r=a+(z-a)*t
   fade=max(0,min(1,(r+22)/11,(46-r)/12)) if region=='leg' else max(0,min(1,(r-4)/12,(74-r)/14))
   if offsetX**2+offsetY**2>.19**2:continue
   gap=(sample(motion['rings'][region],r)-1)*w[u]/255*fade
   sx+=offsetX*gap;sy+=offsetY*gap
  if abs(sx)+abs(sy)>1e-6:
   changed+=1;v[i]+=sx;v[i+1]+=sy
 return changed
def b64(a):return b64encode(a).decode()
def bind(id,filename):
 f=json.load(open('fairy.json' if id=='ramba' else P/(filename+'.json')))
 def decode(x):
  if isinstance(x,dict) and '__p' in x:x=pool[x['__p']]
  if isinstance(x,dict) and 'data' in x:x=x['data']
  return b64decode(x) if isinstance(x,str) else bytes(x)
 hero=filename.startswith('hero')
 raw={k:bytearray() for k in ['pos','col','jnt','wq']}
 for p in f['parts']:
  if p:
   for k in raw:raw[k].extend(decode(p[k]))
 v=array.array('f');v.frombytes(raw['pos'])
 n=len(v)//3
 assert n and len(raw['col'])==3*n and len(raw['jnt'])==len(raw['wq'])==4*n
 assert max(raw['jnt'])<len(f['bones'])
 changed=fit(v,raw['jnt'],raw['wq'],f['bones']) if hero else 0
 if hero:assert changed>0
 raw['pos']=v.tobytes()
 keep=['idle','forward','dodge_roll','hitHigh','topple','mv_sword_ready','mv_sword_cut-1','mv_sword_cut-2','mv_sword_cleave','mv_guard_sword'] if hero else ['idle','wave'] if id=='ramba' else ['idle','forward','swing_neutral','topple','hitHigh','wave']
 clips={}
 for k in keep:
  if k not in f['clips']:continue
  c=f['clips'][k];binary=decode(c['b']['q16'])
  assert len(binary)==c['k']*len(f['bones'])*14
  clips[k]=[c['k'],c.get('s',1),c['b']['s'],b64(binary)]
 assert 'idle' in clips
 print(id,n//3,'triangles',changed,'fitted corners',len(clips),'clips')
 row={'id':id,'bones':f['bones'],'h':f['figH'],'clips':clips,'skin':{k:b64(v) for k,v in raw.items()}}
 Path('cast').mkdir(exist_ok=True)
 Path('cast',id+'.gz').write_bytes(gzip.compress(json.dumps(row,separators=(',',':')).encode(),compresslevel=3,mtime=0))
 return {'source':filename,'bones':len(f['bones']),'triangles':n//3,'fitted':changed,'takes':list(clips),'height':f['figH']}
manifest={}
for poolId in ['f6791992','e630bce8']:
 pool=json.load(open(P/('figpool-'+poolId+'.json')))
 for id,filename in files.items():
  if (id=='carys')==(poolId=='e630bce8'):manifest[id]=bind(id,filename)
manifest['ramba']=bind('ramba','RAMBA.looks')
Path('cast.json').write_text(json.dumps(manifest,separators=(',',':')))
