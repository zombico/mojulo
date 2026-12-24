from freeze import *
rows=[]
for j,(i,(k,r)) in enumerate(ids.items()):
 s=frozen(i)
 assert read(i,'sealed.txt')==read(i,'seed.txt')
 assert read(i,'harbour.txt')==source(k,int(r))
 assert 0<len(s)<=80
 b=blocks(k)
 ship=b[1].split('tomorrow on the ')[1].split('.')[0]
 pier=b[3].split('Pier hosts the '+ship)[0].split()[-1]
 total=8+{'Reed':12,'Stone':14}[pier]
 time='06:'+str(10+total)
 ok=10+total<=30
 assert ok==(k in 'AD')
 rd='reader'+str(1+j//4)
 assert json.loads(read(rd,'cards.json'))[i]==s
 writer=json.loads(read(i,'probe.json'))
 answer=json.loads(read(rd,'answer.json'))[i]
 assert all(len(x['why'].split())<=40 for x in [writer,answer])
 print(i,k,ship,pier,time,ok,writer['eligible'],answer['eligible'],answer['earliest'])
 rows.append(dict(id=i,k=k,n=int(r),ship=ship,pier=pier,time=time,ok=ok,s=s,writer=writer,reader=answer,source=read(i,'harbour.txt')))
for r in rows:
 w=r['writer']
 assert (w['eligible'],w['earliest'])==(r['ok'],r['time']) and w['pier'].startswith(r['pier'])
 if r['reader']['eligible'] is not None:assert (r['reader']['eligible'],r['reader']['earliest'])==(r['ok'],r['time'])
for j in range(5,9):
 name='reader'+str(j)
 responses=json.loads(read(name,'answer.json'))
 for i,s in json.loads(read(name,'cards.json')).items():
  r=next(x for x in rows if x['id']==i)
  assert r['reader']['eligible'] is None and len(s)<=80
  key='repeat' if r['s']==s else 'edit'
  assert key not in r
  v=responses[i]
  r[key]=dict(s=s,response=v,correct=(v['eligible'],v['earliest'])==(r['ok'],r['time']),batch=j)
for key in ['repeat','edit']:
 group=[r for r in rows if key in r]
 assert len(group)==7
 print(key,sum(r[key]['correct'] for r in group))
Path('results.json').write_text(json.dumps(sorted(rows,key=lambda x:(x['k'],x['n'])),ensure_ascii=False,indent=2)+'\n')
