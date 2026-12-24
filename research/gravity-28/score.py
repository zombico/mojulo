from packets import *
editions='base early gate lane bridge ticket'.split()
def truth(i,g,c):
 ship,reed,stone,leg=state(i,g)
 dest=(ship==reed)^(c=='ticket')
 end=9 if c=='early' else 10
 x=9 if c=='lane' else 8
 y,z=12,leg
 if c=='bridge':y,z=min(y,z+1),min(z,y+1)
 t=end+x+(y if dest else z)
 return '06:'+str(t),t<=(31 if c=='gate' else 30)
def grade(a,gt):
 vals=a['arrival'],a['board']
 if vals==gt:return '+'
 if any(v!=None and v!=x for v,x in zip(vals,gt)):return 'X'
 return '?'
data=[]
for g in range(5):
 for i in range(4):
  if not packet(i,g).exists():continue
  s=get(i,g)
  x=dict(i=i,g=g,id=origins[i].upper(),seed=s,world=state(i,g),reader=folder(i,g).name,gas=0)
  if g:
   p=root/names[g-1][i]
   assert (p/'seed.txt').read_text()==get(i,g-1)
   assert (p/'notice.txt').read_text()==notes[g-1]
   purchases=json.loads((p/'ledger.json').read_text()) if (p/'ledger.json').exists() else []
   assert len(purchases)<=3
   a=json.loads((p/'answer.json').read_text())
   x.update(gas=len(purchases),log=purchases,live=a,grade=grade(a,truth(i,g,'base')),notice=notes[g-1],agent=p.name)
  p=folder(i,g)
  if (p/'test.json').exists():
   assert (p/'seed.txt').read_text()==s
   ans=json.loads((p/'test.json').read_text())
   assert set(ans)==set(editions)
   x['tests']=[dict(case=c,gt=truth(i,g,c),a=ans[c],grade=grade(ans[c],truth(i,g,c))) for c in editions]
   x['scores']=''.join(t['grade'] for t in x['tests'])
  data.append(x)
  print(g,x['id'],x['gas'],x.get('grade','.'),p.name,x.get('scores',''))
if len(data)==20 and all('tests' in x for x in data):
 Path('results.json').write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n')
