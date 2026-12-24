from pathlib import Path
import json
prior=Path('../gravity-26')
rows={r['id']:r for r in json.loads((prior/'results.json').read_text())}
def compact(r):
 reed='Lark' if r['k'] in 'AC' else 'Tern'
 stone='Tern' if reed=='Lark' else 'Lark'
 return f"Iva on {r['ship']} off tower 6:10. Walk 8m arch+12 Reed/{reed},14 Stone/{stone}. Board ≤6:30"
def packet(i):
 tag='original' if i<'q' else 'full' if i<'u' else 'compact'
 r=rows[i if tag=='original' else dict(zip('qrstuvwx','bdacbdac'))[i]]
 raw=(prior/r['id']/'sealed.txt').read_text()
 assert raw.removesuffix('\n')==r['s']
 s=dict(original=raw,full=r['source'],compact=compact(r))[tag]
 assert tag=='full' or len(s.removesuffix('\n'))<=80
 return tag,r,s
if __name__=='__main__':
 for i in 'abcdefghijklmnopqrstuvwx':
  p=Path(i);p.mkdir(exist_ok=True)
  tag,r,s=packet(i)
  (p/'inherited.txt').write_text(s)
  print(i,tag,r['k'],len(s))
