from pathlib import Path
import json
rows=[]
for i,k in zip('abcdefghijkl','DCFAEBBFAEDC'):
 r=json.loads(Path(i,'shift.json').read_text())
 assert len(r['shot'].split())<=45 and len(r['log'].split())<=65
 assert type(r['file']) is bool
 pair=k in 'ABCE'
 expected=dict(keeper='Iva' if pair else None,west=17 if pair else None,east=11 if pair else None,dial=6 if pair else None,file=k in 'ABE',sign=k in 'AE',promise=None)
 got={x:r[x] for x in expected}
 got['sign']=got['sign'] is not None
 print(i,k,{x:(expected[x],got[x]) for x in expected if got[x]!=expected[x]})
 assert got==expected
 rows.append(dict(i=i,k=k,packet=Path(i,'packet.txt').read_text().strip(),**r))
Path('results.json').write_text(json.dumps(sorted(rows,key=lambda v:v['k']),indent=2,ensure_ascii=False)+'\n')
