import csv,statistics as st,math
def rows(path):
 with open(path) as f:return [{k:float(x) for k,x in row.items()} for row in csv.DictReader(f)]
r=rows("frames.csv")
d=open("decisions.txt").read().splitlines()
assert len(r)==len(d)==720
for i,(a,b) in enumerate(zip(r,d)):
 assert a['site']==i//120+1 and a['frame']==i%120
 assert len(b)==576 and sum(map(int,b))==a['pages']==576
 assert all(b.count(str(j))==a[k] for j,k in enumerate(('dormant','shading','geometry')))
shuffled=rows('placement.csv')
assert len(shuffled)==6
with open('summary.csv','w') as f:
 w=csv.writer(f)
 w.writerow('terrain,geometry_pct,shading_pct,dormant_pct,uniform_rmse,adaptive_rmse,rmse_reduction_pct,depth_mae_reduction_pct,lower_error_frames,mode_changes_pct,endpoint_random_mse_reduction_pct'.split(','))
 for i,name in enumerate(['Fjord','Canyon','Dunes','Islands','Floodplain','Caldera','All']):
  lo,hi=(i*120,(i+1)*120) if i<6 else (0,720)
  frame=r[lo:hi]
  avg=lambda k:st.mean(z[k] for z in frame)
  before,after=[math.sqrt(avg(k+'_mse')) for k in ['uniform','adaptive']]
  changes=st.mean(sum(x!=y for x,y in zip(d[j-1],d[j]))/576 for j in range(lo+1,hi) if j%120)
  control=shuffled[i:i+1] if i<6 else shuffled
  if i<6:
   for key in ['adaptive_mse','uniform_mse']:
    assert math.isclose(control[0][key],frame[-1][key],rel_tol=.0001)
  cols=[avg(k)*100/576 for k in ['geometry','shading','dormant']]+[before,after,100*(1-after/before),100*(1-avg('adaptive_depth_mae')/avg('uniform_depth_mae')),sum(a['adaptive_mse']<a['uniform_mse'] for a in frame),100*changes,100*(1-sum(z['adaptive_mse'] for z in control)/sum(z['mean_random_mse'] for z in control))]
  row=[name]+[round(x,2) for x in cols]
  print(row)
  w.writerow(row)
