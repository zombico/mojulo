from handoff import *
import json
for j,i in enumerate(order,1):
 p=Path('r%02d'%j,'answer.json')
 if p.exists():
  a=json.loads(p.read_text())
  print(j,i,[v for k,v in a.items() if k!='basis'])
