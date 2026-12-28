import csv,math,statistics as st
def load(name):
 with open(name) as f:return [{k:float(v) for k,v in row.items()} for row in csv.DictReader(f)]
r=load('audit.csv')
ref=load('../earth-05/reference/frames.csv')
p=load('prices.csv')
states=open('states.txt').read().splitlines()
assert len(r)==len(states)==1008 and len(p)==216
for i,(a,s) in enumerate(zip(r,states)):
 k,j=divmod(i,168)
 assert (a['site'],a['frame'])==(k+1,j) and len(s)==576
 assert all(x in '012345' for x in s)
 assert sum(x>='3' for x in s)==a['asked']
 assert sum(int(x)%3 for x in s)==a['render']
 assert 576+a['asked']/4+a['render']+a['tracking']==1296
 if j==0:assert a['asked']==576 and a['fresh_mse']==a['sati_mse']
 else:
  assert a['unchanged']==sum((int(u)-int(v))%3==0 for u,v in zip(s,states[i-1]))
  assert a['inherited_unchanged']==sum(u<'3' and (int(u)-int(v))%3==0 for u,v in zip(s,states[i-1]))
 if j<120:assert math.isclose(a['fresh_mse'],ref[k*120+j]['adaptive_mse'],rel_tol=.0001)
for a in p:
 if a['probe_sixteenths']==4:
  b=r[int(168*(a['site']-1)+a['frame'])]
  for key in ['fresh_mse','sati_mse']:assert math.isclose(a[key],b[key],rel_tol=.0001)
def mean(q,k):return st.mean(a[k] for a in q)
def rm(q,k):return math.sqrt(mean(q,k+'_mse'))
def red(q,k='fresh'):return (1-rm(q,'sati')/rm(q,k))*100
def report(name,q):
 warm=[a for a in q if a['frame']>0]
 skip=576-mean(q,'asked')
 return [name,len(q),*map(lambda x:round(x,3),[
 skip/5.76,mean(warm,'unchanged')/5.76,mean(warm,'inherited_unchanged')/5.76,mean(q,'stale_disagree')*100/skip,mean(q,'render'),rm(q,'fresh'),rm(q,'sati'),red(q),rm(q,'oracle'),rm(q,'frozen'),100*(1-mean(q,'sati_depth')/mean(q,'fresh_depth')),sum(a['sati_mse']<a['fresh_mse'] for a in q),sum(a['sati_mse']>a['fresh_mse'] for a in q),max(a['oldest'] for a in q)])]
with open('summary.csv','w') as f:
 w=csv.writer(f)
 w.writerow('group,frames,checks_saved_pct,unchanged_warm_pct,unchanged_unchecked_warm_pct,unchecked_disagree_pct,render_pages,fresh_rmse,sati_rmse,rmse_reduction_pct,oracle_rmse,frozen_rmse,depth_mae_reduction_pct,wins,losses,max_age'.split(','))
 for i,n in enumerate(['Fjord','Canyon','Dunes','Islands','Floodplain','Caldera']):
  w.writerow(report(n,r[i*168:i*168+168]))
 for n,sel in [('All',lambda j:True),('Approach',lambda j:j<120),('First changed or restored frame',lambda j:j in (120,144)),('Settled',lambda j:j>=120 and j not in (120,144))]:
  w.writerow(report(n,[a for a in r if sel(a['frame'])]))
with open('sensitivity.csv','w') as f:
 w=csv.writer(f);w.writerow(['probe_price','frames','fresh_rmse','sati_rmse','reduction_pct'])
 for x in [0,1,2,4]:
  q=[a for a in p if a['probe_sixteenths']==x]
  assert len(q)==54
  w.writerow([x/16,len(q),round(rm(q,'fresh'),3),round(rm(q,'sati'),3),round(red(q),2)])
print(open('summary.csv').read(),open('sensitivity.csv').read())
