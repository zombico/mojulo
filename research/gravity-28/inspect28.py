from setup import *
for g,row in enumerate(names,1):
 for i,n in enumerate(row):
  p=Path(n)
  if (p/'seed-out.txt').exists():
   s=(p/'seed-out.txt').read_text().removesuffix('\n')
   print(g,n,len(s),s,[k for k,v in json.loads((p/'ledger.json').read_text())] if (p/'ledger.json').exists() else [])
