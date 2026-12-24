from render import *
import re
rows=[]
for i in 'abcdefghijklmn':
 report=Path(i,'report.txt').read_text()
 req=[x in report for x in ['running toward','submerged','sharing supper','desk opens']]
 case='G' if 'wrapping' in report else 'ABCDEF'[['1111','0111','0011','0001','0000','0100'].index(''.join(str(int(v)) for v in req))]
 o=json.loads(Path(i,'order.json').read_text())
 m,p,f=o['marks'],o['pages'],o['finish']
 assert set(m)<=set('iva_pier iva_door pennant_pier pennant_window scarf_rail scarf_window gulls skiff basket'.split())
 assert set(p)<=set('iva jetty boat sky'.split())
 assert len(p)==len(set(p)) and len(m)==len(set(m))
 assert len(o['note'].split())<=55
 for k,v in f.items():
  if k in ['sky','horizon','sea']:assert re.fullmatch('#[0-9a-fA-F]{6}',v)
  elif k=='zoom':assert 1<=v<=1.45
  else:assert 0<=v<=dict(bloom=2,glint=2,texture=2,grain=.2,mist=.7)[k]
 for tag in ['iva','pennant','scarf']:assert sum(x.startswith(tag+'_') for x in m)<=1
 body=any(x.startswith('iva_') for x in m)
 assert not(body and 'iva' in p)
 cost=len(m)+2*body+len(p)+len(f)
 assert cost<=8
 inventory=set(p)|({'iva'} if body else set())
 # The two raised hands were specified in the notes, not in the marks.
 hold='hold' in o['note'].lower() or 'raised hand' in o['note'].lower()
 if hold:assert {'pennant_pier','iva_pier'}<=set(m)
 check=['iva_pier' in m,any(x.startswith('pennant_') for x in m) and (case!='G' or hold),any(x.startswith('scarf_') for x in m),'iva' in inventory]
 assert all(have or not need for have,need in zip(check,req)),(i,req,check)
 rows.append(dict(id=i,case=case,report=report,cost=cost,body=body,hold=hold,page='iva' in inventory,desk='accepted' if req[3] else 'closed',**o))
rows.sort(key=lambda r:r['case'])
Path('results.json').write_text(json.dumps(rows,indent=2)+'\n')
render([(r['id']+'/final',r) for r in rows])
for a,b in zip(rows[::2],rows[1::2]):
 assert a['case']==b['case'] and a['cost']==b['cost']
 assert Path(a['id'],'final.png').read_bytes()==Path(b['id'],'final.png').read_bytes()
 print(a['case'],a['id'],b['id'],a['cost'],a['marks'],a['page'])
assert len({Path(i,'final.png').read_bytes() for i in 'egfi'})==1
print(sum(x['cost'] for x in rows),sum(x['desk']=='accepted' for x in rows))
