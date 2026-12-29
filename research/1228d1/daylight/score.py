from controls import *
import numpy as np
sub=json.loads(Path('submissions.json').read_text())
N=512*288*3
F=np.zeros((2,11,32),dtype='int64')
T=np.zeros((2,11,32,32),dtype='int64')
rows=np.loadtxt('deltas.csv',delimiter=',',dtype=np.int64,skiprows=1)
assert rows.shape==(2*(32+10240),6)
v,t,a,b,E,G=rows.T
F[v,t,b]=E;T[v,t,a,b]=G
assert not F[:,:,31].any() and not T[:,:,31,31].any()
rt=np.loadtxt('price.csv',delimiter=',');pt=np.loadtxt('scout.csv',delimiter=',')
assert rt.shape==(64,11)
def detail(v,s,decision=0):
 p=[int(i) for i in s];raw=F[v,np.arange(11),p]/N
 flicker=T[v,np.arange(1,11),p[:-1],p[1:]]/N
 charge=usage(s);frames=rt[(rt[:,1]==v)&np.isin(rt[:,0],list(set(s)))]
 pilot=pt[pt[:,1]==v]
 cpu=pilot[:,-1].sum()+frames[:,-1].sum()+decision
 samples=pilot[:,6].sum()+frames[:,6].sum()
 cap=[130.903907,116.762989][v]
 states=np.array([[int(i>>j&1) for j in range(5)] for i in s])
 return dict(masks=p,costs=charge,gas=sum(charge),primary=int(samples),cpu=round(cpu,4),cap=cap,
   admissible=bool(sum(charge)<=10670 and len(set(s))<=4 and cpu<=cap),n=len(set(p)),changes=sum(int(x!=y) for x,y in zip(p,p[1:])),active=states.sum(0).tolist(),
   per=raw.tolist(),temporal=flicker.tolist(),mae=float(raw.mean()),motion=float(flicker.mean()),score=float(raw.mean()+.65*flicker.mean()),unseen=float(raw[1::2].mean()))
def oracle(v):
 # score times (2200 * N) = 200*sum(frame) + 143*sum(change). Pareto prune per end state.
 prev=[{gas[m]:(200*int(F[v,0,m]),[m])} for m in range(32)]
 for t in range(1,11):
  cur=[]
  for m in range(32):
   opts={}
   for k in range(32):
    fee=gas[m]+gas[m&~k]//2
    val=200*int(F[v,t,m])+143*int(T[v,t,k,m])
    for budget,(loss,path) in prev[k].items():
     b=budget+fee
     if b>10670:break
     q=loss+val
     if b not in opts or opts[b][0]>q:opts[b]=(q,path)
   best=10**20;pf={}
   for b in sorted(opts):
    q,path=opts[b]
    if q<best:pf[b]=(q,path+[m]);best=q
   cur.append(pf)
  prev=cur
 return min((cost,b,path) for stack in prev for b,(cost,path) in stack.items())[2]
results=[]
for v in range(2):
 d={i:detail(v,rec[v]['schedule'],rec[v]['seconds']) for i,rec in sub.items()}
 assert all(a['admissible'] for a in d.values())
 d['C']=detail(v,[15]*11)
 fixed=[detail(v,[m]*11) for m in range(32) if gas[m]<=970]
 d['fixed']=min(fixed,key=lambda r:r['score'])
 d['bound']=detail(v,oracle(v))
 d['full']=detail(v,[31]*11)
 d['bare']=detail(v,[0]*11)
 results.append(d)
 for k,x in d.items():
  print(v,k,x['masks'],x['gas'],round(x['score'],4),round(x['mae'],4),round(x['motion'],4),x['cpu'],x['admissible'])
Path('results.json').write_text(json.dumps(results,indent=1))
with open('scores.csv','w') as f:
 w=csv.writer(f);fields='gas primary cpu cap admissible n changes mae motion score unseen'.split()
 w.writerow(['view','plan',*fields,*[f't{i}' for i in range(11)]])
 for v,d in enumerate(results):
  for k,a in d.items():w.writerow([v,k,*[a[i] for i in fields],*a['masks']])
