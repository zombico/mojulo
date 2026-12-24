import json
from handoff import seed,order,Path
ev=json.loads(Path('evidence.json').read_text())
rows=[]
for j,i in enumerate(order,1):
 p=Path('r%02d'%j)
 assert (p/'seed.txt').read_text()==seed(i)
 a=json.loads((p/'answer.json').read_text())
 assert len(a['beat'].split())<=40 and len(a['basis'].split())<=75
 s=seed(i).removesuffix('\n')
 budget=int(Path('w'+i,'limit.txt').read_text()) if i.isalpha() else len(s)
 assert a['words']==None
 for key,ok in zip('dial file owner origin correction meal'.split(),[6,True,'Iva','Sol','Iva','not eaten']):
  assert a[key] in [ok,None,False]
 dep=(a['departure'] or '').lower()
 vals=[a[key] for key in 'dial file owner meaning origin correction meal'.split()]+['station' in dep or 'post' in dep,bool(dep)]
 got=''.join(str(int(bool(x))) for x in vals)
 n=sum(x==y=='1' for x,y in zip(ev[i],got))
 print(j,i,budget,ev[i],got,n)
 rows.append(dict(j=j,i=i,budget=budget,seed=s,kept=ev[i],got=got,n=n,a=a))
 # Literal review of responses to the full ritual question. The two compressed
 # answers identify supper but omit the shared arrangement.
 r=rows[-1]
 r['grade']=''.join('~' if q==3 and j in [1,12] else '+' if x==y=='1' else '?' if y=='1' else '.' if x=='1' else '-' for q,(x,y) in enumerate(zip(ev[i],got)))
 del r['n']
for cap in [1462,640,320,160,80,0]:
 group=[r for r in rows if r['budget']==cap]
 print(cap,[sum(r['grade'][i]=='+' for r in group) for i in range(9)],sum(r['grade'].count('+') for r in group))
Path('results.json').write_text(json.dumps(rows,indent=2,ensure_ascii=False)+'\n')
