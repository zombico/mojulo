from score import *
for g in range(5):
 group=[x for x in data if x['g']==g]
 print('gen',g,'gas',sum(x['gas'] for x in group))
 for j in range(7):
  ts=[t for r in group for k,t in enumerate(r.get('tests',[])) if j==k or j==6 and k]
  print(j,*[sum(t['grade']==m for t in ts) for m in '+?X'],sum(t['gt'][1]==t['a']['board'] for t in ts))
for x in data:
 for t in x.get('tests',[]):
  if t['grade']!='+' or t['case']=='ticket':
   print(x['id'],x['g'],t['case'],t['grade'],t['a']['why'])
