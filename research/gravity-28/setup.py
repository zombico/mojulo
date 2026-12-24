from pathlib import Path
import json,sys
root=Path(__file__).resolve().parent
origins='dejp'
# random-looking directory identifiers, one independent context each
names=['fern tide iris coal'.split(),'oak ash moon pear'.split(),'star pine loom moss'.split(),'jade salt rose blue'.split()]
notes=['The two ferries exchange piers. Tickets stay with the vessel.','The footpath from the arch to Stone Pier now takes 11 minutes.','The two ferries exchange piers. Tickets stay with the vessel.','The footpath from the arch to Stone Pier now takes 14 minutes.']
def state(i,g):
 ship='Tern' if i==3 else 'Lark'
 reed='Lark' if g in (1,2) else 'Tern'
 stone='Tern' if reed=='Lark' else 'Lark'
 leg=11 if g in (2,3) else 14
 return ship,reed,stone,leg
def packet(i,g):
 if not g:return root.parent/'gravity-26'/origins[i]/'sealed.txt'
 return root/names[g-1][i]/'seed-out.txt'
def get(i,g):
 s=packet(i,g).read_text().removesuffix('\n')
 assert 0<len(s)<=80,(i,g,len(s))
 return s
def prepare(g):
 for i,n in enumerate(names[g-1]):
  p=root/n;p.mkdir(exist_ok=True)
  for key,s in [('seed',get(i,g-1)),('notice',notes[g-1])]:
   f=p/(key+'.txt')
   if f.exists():assert f.read_text()==s
   else:f.write_text(s)
if __name__=='__main__':prepare(int(sys.argv[1]))
