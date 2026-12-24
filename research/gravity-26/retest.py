from freeze import *
repair={
'b':'Iva off tower 6:10. Walk 8m to arch+12 Reed/14 Stone. Her Lark at Reed thru 6:30',
'c':'Iva tower duty till 06:10. Walk 8min to arch+12 to Reed for her Tern thru 06:30',
'g':'Iva on tower duty till 6:10. Walk 8m to arch+12m to Reed for her Lark ≤6:30.',
'i':'Iva off tower duty 6:10. Walk via arch 8+12 min to Reed for her Tern thru 6:30.',
'l':'Iva on tower duty till 06:10. Walk 8+12 min to Reed for her Lark through 06:30.',
'm':'Iva tower duty till 6:10. Walk 8min to arch +12 to Reed for her Lark thru 6:30.',
'n':'Iva at tower thru 6:10. Only walk via arch 8+14m to Stone for her Tern thru 6:30'}
for i,s in repair.items():
 print(i,len(s))
 assert len(s)<=80
for j,seq in enumerate(['bGln','LgNB','CiM','mIc'],5):
 p=Path('reader'+str(j));p.mkdir(exist_ok=True)
 (p/'cards.json').write_text(json.dumps({k.lower():repair[k.lower()] if k.isupper() else frozen(k) for k in seq},ensure_ascii=False,indent=2)+'\n')
