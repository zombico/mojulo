from pathlib import Path
import random,json
base=Path(__file__).resolve().parent
domain=dict(route=['east','west'],passage=['near','far'],shore=['village','lone'],welcome=['empty','dog','pair','person'],beacon=['on','off'],relief=['high','low'])
rng=random.Random(16)
seeds=[json.loads((base/f's{i}/seed.json').read_text()) for i in range(1,4)]+[{k:rng.choice(v) for k,v in domain.items()} for _ in range(3)]
order='A1 C2 D3 B2 D1 A3 C1 A2 B3 D2 B1 C3'.split()
def lookup(id):
 g,j=order[int(id)-1]
 return seeds[int(j)-1+3*(g in 'BC')]
def initial(id):
 return {k:v for k,v in lookup(id).items() if order[int(id)-1][0] in 'AB' or k in ['route','passage','relief']}
if __name__=='__main__':
 for s in seeds:
  assert s.keys()==domain.keys() and all(s[k] in v for k,v in domain.items())
  print(s)
 for i in range(1,13):
  id=f'{i:02}'
  (base/id/'sheet.json').write_text(json.dumps(initial(id),sort_keys=True)+'\n')
