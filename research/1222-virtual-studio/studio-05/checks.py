from pathlib import Path as P
import json,math,itertools as it
a,b,c,d=[json.loads(P(v+'.json').read_text()) for v in ['anonymous','numbers','stem','ending']]
def trace(t):
 if type(t)==int:return t
 return [trace(child) for _,child in t]
def raw(t):
 if type(t)==int:return None
 return [[i,raw(child)] for i,child in t]
for k in a:
 assert trace(a[k])==trace(b[k])==trace(c[k])
 assert raw(a[k])==raw(d[k])
assert [k for k in a if a[k]!=b[k]]==['02']
for m in ('','numbers-','stem-','ending-'):
 r=json.loads(P(m+'results.json').read_text())
 assert sum(len(v['leaves']) for v in r['profiles'].values())==1633
 for f,pack in r['runs'].items():
  for label,v in pack.items():
   key='ABC' if f=='river' else 'BCDA'
   assert len(v['ranked'])==math.factorial(len(key))
   assert sorted(key)==sorted(v['best'][0])
   assert v['ranked'][v['rank'][0]-1][1]<=dict(v['ranked'])[key]+1e-9
   for order,cost in v['ranked']:
    assert math.isclose(cost,sum(row['ABC'.index(x)] for row,x in zip(v['matrix'],order) if x!='D'))
print('Verified 1,633 terminal paths per extraction. Only cinema 02 changes under numeric masking. All 1,560 assignment costs agree.')
