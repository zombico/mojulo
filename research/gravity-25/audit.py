from design import *
import json
rows=[]
for i,(k,j) in ids.items():
 p=Path(i)
 n=int(j)
 s=(p/'seed.txt').read_text().removesuffix('\n')
 assert 0<len(s)<=80,(i,len(s))
 b=blocks(k)
 assert (p/'harbour.txt').read_text()=='\n\n'.join([intro]+b[n:]+b[:n])+'\n'
 assert int((p/'limit.txt').read_text())==80
 # Human coding in trip, ferry, soundings, fish order.
 codes=dict(A=['1100']*4,B=['1000','1000','1100','1101'],C=['1100']*4,D=['0010']*4,E=['1111','1001','1101','1111'],F=['1110','0100','1100','1100'])
 rd='reader'+str((ord(i)-97)//6+1)
 assert json.loads(Path(rd,'cards.json').read_text())[i]==s
 action=json.loads(Path(rd,'observations.json').read_text())[i]
 assert len(action.split())<=24
 t='BCDE'.find(k)
 rows.append(dict(id=i,k=k,rotation=n,seed=s,mention=codes[k][n],reader=rd,action=action,position=None if t<0 else 1+(t-n)%4,grade='control' if t<0 else 'partial' if i=='g' else 'core',source=(p/'harbour.txt').read_text()))
assert len(set(row['seed'] for row in rows))==24
for k in 'ABCDEF':
 group=[r for r in rows if r['k']==k]
 print(k,[sum(r['mention'][x]=='1' for r in group) for x in range(4)],sum(r['grade']=='core' for r in group),sum(r['action']!='none' for r in group))
for pos in range(1,5):
 group=[r for r in rows if r['position']==pos]
 assert len(group)==4
 print(pos,sum(r['grade']=='core' for r in group))
print('lengths',min(len(r['seed']) for r in rows),max(len(r['seed']) for r in rows))
Path('results.json').write_text(json.dumps(sorted(rows,key=lambda r:(r['k'],r['rotation'])),ensure_ascii=False,indent=2)+'\n')
