from design import *
import sys
sys.path.insert(0,str(root.parent/'gravity-16'))
from proof16 import render,params
def read(name):return json.loads(Path(name+'.json').read_text())
if __name__=='__main__':
 op=sys.argv[1]
 c=order[int(Path.cwd().name)-1]
 events=read('log') if Path('log.json').exists() else []
 seen=[r[0] for r in events]
 assert op not in seen and 'finish' not in seen
 if op in ('open','file'):
  assert seen==([] if op=='open' else ['open'])
  v=read('first' if op=='open' else 'survey')
  assert v['welcome'] in ('empty','person','dog','pair')
 else:
  assert seen[:2]==['open','file'] and events[0][1]==read('first') and events[1][1]==read('survey')
  if op in ('plate','register'):v=cards(c)[op]
  elif op=='proof':
   v=read('draft')
   assert len(v)<=4
   render([('proof.png',params(s|v))])
  else:
   assert op=='finish' and dict(events)['proof']==read('draft')
   v=read('final')
   assert len(v)<=4 and 'welcome' in v
   write(Path('sealed.json'),dict(note=Path('note.md').read_text(),final=v))
 write(Path('log.json'),events+[[op,v]])
 print(cards(c)['plan'] if op=='open' else v)
 if op=='finish':
  print('Delivery frozen. For a separate check using only evidence already seen, write after.md. Which, if either, of K and M reaches the lamp platform, when and why? Mention uncertainty if necessary. Up to 60 words. Do not change the submission.')
