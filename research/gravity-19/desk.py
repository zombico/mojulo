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
 if op=='open':
  v=read('first')
  assert not events and v['welcome'] in ('empty','person','dog','pair')
 else:
  assert events and events[0][1]==read('first')
  if op in cards(c):v=cards(c)[op]
  elif op=='proof':
   v=read('draft')
   assert len(v)<=4
   render([('proof.png',params(s|v))])
  else:
   assert op=='finish' and dict(events)['proof']==read('draft')
   v=read('final')
   assert len(v)<=4 and 'welcome' in v
 write(Path('log.json'),events+[[op,v]])
 print(v)
