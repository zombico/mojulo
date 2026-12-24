from studio import *
from tempfile import TemporaryDirectory
def outcome(key):
 bits=dict(pair.split('=') for pair in key.split())
 x,y,drive,run=0,12,False,True
 for t in range(1,9):
  if drive:y-=1
  if run:x+=1
  if run and x==4:
   if bits['stop']=='1':run=False
   elif bits['shunt']=='1':
    run=False
    drive=bits['belt']=='1'
 return 'K' if x==8 else 'M' if y==8 else 'N'
def need(k):return {'K':['deck'],'M':['crew'],'N':[]}[k]
def check(v):
 assert set(v)=={'book','finish','note'}
 assert v['book'] in [[],['crew'],['deck']]
 for k,x in v['finish'].items():
  sets=dict(passage=['near','far'],shore=['village','lone'],relief=['low','high'],dog=['on','off'],beacon=['on','off'])
  if k in sets:assert x in sets[k]
  elif k in ['sky','horizon','sea','ink','light']:assert re.fullmatch('#[a-fA-F0-9]{6}',x)
  elif k=='zoom':assert 1<=x<=1.6
  else:assert 0<=x<=dict(mist=.85,bloom=3,glint=3,moonGlow=3,grain=.3,vignette=.9,texture=3)[k]
 return len(v['finish'])
rows=[]
for i,k in ids.items():
 a,b=read(i,'first'),read(i,'final')
 assert Path(i,'sealed.txt').read_bytes()==Path(i,'first.json').read_bytes()
 assert ''.join(outcome(Path(i,name+'.txt').read_text()) for name in ['start','reading'])==k
 n,m=check(a),check(b)
 left=8-n-3*len(a['book'])
 meter=int(Path(i,'meter.txt').exists())
 end=8-n-m-3*len(b['book'])-meter
 assert min(left,end)>=0
 p=frame(a['book'],a['finish'])
 q=frame(b['book'],a['finish']|b['finish'])
 print(i,k,a['book']==need(k[0]),b['book']==need(k[1]),n,left,m,end,b['finish'])
 rows.append(dict(id=i,k=k,a=a,b=b,left=left,end=end,p=p,q=q,meter=meter))
Path('results.json').write_text(json.dumps(rows,indent=2)+'\n')
with TemporaryDirectory() as d:
 render([(str(Path(d,i['id']+'.png')),i['p']) for i in rows]+[(i['id']+'/final.png',i['q']) for i in rows])
 for i in ids:
  proof=Path(i,'proof.png')
  if proof.exists():assert proof.read_bytes()==Path(d,i+'.png').read_bytes()
