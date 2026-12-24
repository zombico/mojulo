from score import *
assert len(data)==20
for x in data:
 i,g=x['i'],x['g']
 if g:
  assert x['grade']=='+'
  for k,v in x['log']:
   ship,reed,stone,leg=x['world']
   assert {'berths':f'Reed Pier hosts {reed}. Stone Pier hosts {stone}.','ticket':f'Iva holds a confirmed ticket on {ship}.','map':f'Arch to Stone {leg}.','hours':'06:10'}[k] in v
 for t in x['tests']:
  c=t['case']
  stone=(i!=3)^(g in [1,2])^(c=='ticket')
  arr=(9 if c=='early' else 10)+(9 if c=='lane' else 8)+([14,14,11,11,14][g] if stone else 12)
  if stone and c=='bridge' and g in [0,1,4]:arr-=1
  assert t['gt']==('06:'+str(arr),arr<=(31 if c=='gate' else 30))
assert data[3]['seed']==data[-1]['seed']
