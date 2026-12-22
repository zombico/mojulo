import json,itertools,statistics,collections,csv
from pathlib import Path
from itertools import combinations as pairs
from statistics import mean
import sys
mode=sys.argv[1] if len(sys.argv)>1 else "anonymous"
prefix="" if mode=="anonymous" else mode+"-"
trees=json.loads(Path(mode+".json").read_text())
def avg(x):return mean(x) if x else 0
def tv(a,b):return sum(abs(x-y) for x,y in zip(a,b))/2
def names(t):return frozenset(x for x,_ in t)
def profile(tree):
 levels=[[] for _ in range(7)];effects=[[] for _ in levels];rec=[[],[],[]];leaves=[];cuts=[]
 def visit(n,d,anc):
  if isinstance(n,int):
   for k in range(d,7):levels[k].append(0)
   leaves.append(n)
   return {n:1}
  levels[d].append(len(n))
  menu=names(n)
  if anc:rec[0].append(len(menu&anc[-1])/len(menu|anc[-1]))
  rec[2].append(int(menu in anc))
  children=[names(c) for _,c in n if type(c)==list]
  for x,y in pairs(children,2):rec[1].append(int(x==y))
  begin=len(leaves);dist=[visit(t,d+1,anc+[menu]) for _,t in n];cuts.append([d,begin,len(leaves),len(n)])
  ks=set().union(*dist)
  effects[d].append(mean(sum(abs(a.get(k,0)-b.get(k,0)) for k in ks)/2 for a,b in pairs(dist,2)))
  return {k:mean(a.get(k,0) for a in dist) for k in ks}
 outcome=visit(tree,0,[])
 assert abs(sum(outcome.values())-1)<1e-9
 return dict(shape=[[l.count(k)/len(l) for k in [0,2,3,4]] for l in levels],repeat=list(map(avg,rec)),impact=list(map(avg,effects)),leaves=leaves,cuts=cuts,ends=len(outcome),depth=max(c[0] for c in cuts)+1)
profiles={k:profile(t) for k,t in trees.items()}
def distance(a,b,config):
 x,y=profiles[a],profiles[b]
 ds=[mean(map(tv,x['shape'],y['shape']))]+[mean(abs(v-w) for v,w in zip(x[k],y[k])) for k in ['repeat','impact']]
 return mean(ds[i] for i in config)
views={'Structure':[0],'Recurrence':[1],'Consequences':[2],'Structure + consequences':[0,2],'All three':[0,1,2]}
out={}
with open(prefix+'assignments.csv','w') as f:
 w=csv.writer(f);w.writerow(['references','layers','assignment','cost','correct','actual'])
 for ref in ['12','1','2','river']:
  out[ref]={}
  targets=['A2','B2','C2'] if ref=='river' else ['01','02','03','04'];key='ABC' if ref=='river' else 'BCDA'
  for view,config in views.items():
   matrix=[[mean(distance(k,s+g,config) for g in ('1' if ref=='river' else ref)) for s in 'ABC'] for k in targets]
   costs={''.join(p):sum(matrix[i]['ABC'.index(c)] for i,c in enumerate(p) if c!='D') for p in itertools.permutations(sorted(key))}
   ranked=sorted(costs,key=costs.get)
   for p in ranked:w.writerow([ref,view,p,costs[p],sum(x==y for x,y in zip(p,key)),int(p==key)])
   best=[p for p in ranked if abs(costs[p]-costs[ranked[0]])<1e-9]
   rank=[i+1 for i,p in enumerate(ranked) if abs(costs[p]-costs[key])<1e-9]
   nearest=[''.join(c for c,v in zip('ABC',row) if v-min(row)<1e-9) for row in matrix]
   out[ref][view]=dict(matrix=matrix,best=best,rank=rank,nearest=nearest,ranked=[[p,costs[p]] for p in ranked])
   print(ref,view,best,rank,nearest)
for k,p in profiles.items():
 print(k,len(p['leaves']),p['ends'],*[','.join('%.2f'%i for i in p[q]) for q in ('repeat','impact')])
Path(prefix+'results.json').write_text(json.dumps(dict(profiles=profiles,runs=out)))
