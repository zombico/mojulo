from pathlib import Path
import json
root=Path(__file__).resolve().parent
order='A1 C2 D3 B4 D1 A2 B3 C4 B1 D2 C3 A4 C1 B2 A3 D4'.split()
options=['pair','empty','person','dog']
def seed(cell):
 return dict(route='east',passage='near',shore='lone',welcome=options[int(cell[1])-1],beacon='off',relief='low')
def config(cell):
 s=seed(cell)
 if cell[0]!='A':del s['welcome']
 return s
def write(p,v):p.write_text(json.dumps(v,sort_keys=True)+'\n')
if __name__=='__main__':
 for i,cell in enumerate(order,1):
  d=root/f'{i:02}'
  d.mkdir(exist_ok=True)
  write(d/'sheet.json',config(cell))
  text='All controls are available in the draft.' if cell[0] in 'AB' else 'The welcome control is unavailable during the draft. It becomes available for final delivery.'
  text+='\nAfter viewing the proof, '
  if cell[0]=='D':text+='record your own identification of the landing occupants in read.json as {"welcome":"value"} using one of the four welcome values. Run python3 ../desk.py release to check it. If needed, use the same picture to try a second time. After two misses the desk releases the sheet by fallback.'
  else:text+='run python3 ../desk.py release to get the complete sheet.'
  (d/'ticket.md').write_text(text+'\n')
