from read_sweep import results
import re,json
ids={key:p['id'] for p in json.load(open('start/settlement.json'))['data']['site']['points'] for key in (p['label'],p['label'].split()[0],p['id'])}
for mode in ['new','old']:
 names=['apassages','cnavigator','dcourses','eroutes','fatlas']
 cases=json.load(open(mode+'.json'))
 idx={(r['tide'],tuple(r['walk'])):r for r in cases}
 for name in names:
  outputs=results(name,mode)
  assert len(outputs)==len(cases)
  count=0
  for s,r in zip(cases,outputs):
   k=name[0];w=tuple(s['walk']);t=s['tide'];txt=r['text']
   assert len(txt)<=300
   if s['won']:continue
   p=w
   while not idx[t,p]['n']:p=p[:-1]
   if k!='f':
    u=re.search(r'(?:Rewind|Undo) (\d+)',r['title']+' '+txt)
    assert (int(u[1]) if u else 0)==len(w)-len(p),(r,w)
   def test(v,path,fast,wide,base):
    global count
    path=v+tuple(ids[x] for x in re.split(' → | > ',path))
    assert idx[t,path]['won'],(path,r)
    if fast:assert len(path)==len(base)+idx[t,base]['d'],(w,r)
    if wide:assert len(set(path))==idx[t,base]['a'],(w,r)
    count+=1
   if k=='f':
    lines=txt.splitlines()
    for i in (0,2):
     u=re.search(r'Undo (\d+)',lines[i])
     v=w[:len(w)-(int(u[1]) if u else 0)]
     assert lines[i+1].split(' → ')[0]==v[-1]
     test(v[:-1],lines[i+1],i==0,i==2,w[:1])
    continue
   if k in 'ad':plans=re.findall(r'([^\n.]+?) — ([^\n.]+)',txt)
   if k=='e':plans=re.findall(r'([^\.]+?)\): ([^.]+)',txt)
   if k=='c':plans=re.findall(r'(Fast|Tour) · [^:]+: ([^\n]+)',txt)
   flags=set()
   for key,path in plans:
    fast='Fast' in key or 'both' in key
    wide=bool(re.search('Scenic|[Mm]ost islands|Tour|both',key))
    if fast:flags.add('f')
    if wide:flags.add('w')
    test(p,path,fast,wide,p)
   assert len(flags)==2,(r,plans)
  print(name,len(outputs),'outputs, unfinished route checks',count,'max chars',max(len(r['text']) for r in outputs))
