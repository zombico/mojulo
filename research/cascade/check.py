from read_sweep import results
import json,re
import sys
cases=json.load(open(sys.argv[1]+'.json'))
labels={p['id']:p['label'] for p in json.load(open('start/settlement.json'))['data']['site']['points']}
index={(s['tide'],tuple(s['walk'])):s for s in cases}
for code in sys.argv[2:]:
 k='abc'['abcdef'.index(code[-1])%3]
 outputs=results(code,sys.argv[1])
 assert len(outputs)==len(cases)
 for s,r in zip(cases,outputs):
  title,text=r['title'],r['text']
  w=tuple(s['walk']);t=s['tide']
  assert ('beam' in title)==s['won']
  if s['won']:continue
  p=w
  while not index[t,p]['n']:p=p[:-1]
  q=index[t,p];u=len(w)-len(p)
  m=re.match('Undo (\\d+)',title if k=='a' else text)
  assert (int(m[1]) if m else 0)==u
  if u:assert 'to '+labels[p[-1]] in (title if k=='a' else text.split('.')[0])
  expected={labels[x]:(len(p)+d,a) for x,(n,d,a) in q['opts'].items() if n}
  if k=='b':
   if 'min moves from here' in text:
    found={x:(int(d)+len(p)-1,int(a)) for x,d,a in re.findall('('+'|'.join(labels.values())+r') (\d+)/(\d+)',text)}
    assert found==expected,(r,expected)
   else:assert set(text.split('Winning exits: ')[1].split('.')[0].split(' or '))==set(expected)
   for j,caption in [(1,'Fastest'),(2,'Most islands')]:
    root=index[t,w[:1]]
    target=root['d'] if j==1 else root['a']
    v=w
    def ok(v):
     h=index[t,v]
     return (h['d']+len(v)-1 if j==1 else h['a'])==target
    while not ok(v):v=v[:-1]
    hint=text.split(caption+' ('+str(target)+(' moves' if j==1 else '')+'): ')[1].split('.')[0]
    assert hint in {('undo '+str(len(w)-len(v))+', then ' if w!=v else '')+labels[x] for x in index[t,v]['opts'] if ok(v+(x,))},(w,hint,v)
  else:
   if k=='c':assert int(re.search(r'(\d+) winning route',text)[1])==q['n']
   found=dict((x,(int(d),int(a))) for x,d,a in re.findall('('+'|'.join(labels.values())+r')'+(r' \((\d+) / (\d+)\)' if k=='a' else r' / move (\d+) / (\d+)'),text))
   assert found==expected,(found,expected,r)
 print(code,len(outputs),'passed. Longest text',max(len(x['text']) for x in outputs))
