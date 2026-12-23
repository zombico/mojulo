import json
from pathlib import Path
grids=[json.loads(Path(f'transfer{i}.json').read_text()) for i in range(3)]
def svg(grid,name):
 paths=[]
 for d,row in enumerate(grid):
  for t in row:
   if t-1 not in row:
    end=t
    while end+1 in row:end+=1
    paths.append(f'M{t+30} {d*2+24}h{end-t+1}')
 panel=f'''<div><b>{name}</b><svg viewBox="0 0 340 216" xmlns="http://www.w3.org/2000/svg">
 <path d="M30 24H330V182H30Z" stroke="#47636b" fill="#142d38"/>
 <path d="M30 124H330" stroke="#ffce75" stroke-opacity=".65"/>
 <path d="M30 24L109 182" stroke="#688287" stroke-dasharray="2 3"/>
 <path stroke-width="2" stroke="#7fe6bb" d="{' '.join(paths)}"/>
 <g fill="#b9d2d4" font-family="monospace" font-size="11"><text x="6" y="27">0</text><text x="6" y="127">50</text><text x="6" y="183">79</text><text x="28" y="201">0</text><text x="164" y="201">150</text><text x="309" y="201">299</text></g></svg>'''
 return panel+f'<small>{sum(map(len,grid)):,} successful scripts</small></div>'
panels=''.join(svg(g,s) for g,s in zip(grids,['Original','Fourth director','Fixed width']))
for g in grids:print(sum(map(len,g)),[(i,len(a)) for i,a in enumerate(g) if a][:8])
for g in grids[1:]:
 print('diff',sum(len(set(a)^set(b)) for a,b in zip(grids[0],g)), 'diff by count',sum(len(a)!=len(b) for a,b in zip(grids[0],g)))
print('diff between two',sum(len(set(a)^set(b)) for a,b in zip(grids[1],grids[2])))
