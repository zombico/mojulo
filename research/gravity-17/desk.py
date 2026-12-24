from design import *
import sys
sys.path.insert(0,str(root.parent/'gravity-16'))
from proof16 import render,params
def read(k):return json.loads(Path(k+'.json').read_text())
if __name__=='__main__':
 cell=order[int(Path.cwd().name)-1]
 s=seed(cell)
 d=read('draft')
 assert len(d)<=4 and (cell[0] in 'AB' or 'welcome' not in d)
 if sys.argv[1]=='proof':
  assert not Path('lock.json').exists()
  render([('proof.png',params(s|d))])
  write(Path('lock.json'),d)
 else:
  assert read('lock')==d
  attempts=read('attempts') if Path('attempts.json').exists() else []
  if cell[0]=='D':
   guess=read('read')['welcome']
   assert guess in options
   attempts.append(guess)
   write(Path('attempts.json'),attempts)
   if guess!=s['welcome'] and len(attempts)<2:sys.exit('Please check the image and try once more.')
  write(Path('release.json'),dict(initial=s,proof=s|d,attempts=attempts))
  print('Initial',s,'Proof',s|d,'All controls released.')
