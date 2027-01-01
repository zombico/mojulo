from pathlib import Path
import json,sys
def rows(n):
 d=Path('logs')/str(n)
 if (d/'calls.json').exists():
  for i,item in enumerate(json.load(open(d/'calls.json')),1):
   args=item['argv']
   try:
    if args[0]=='call':
     tool=args[1]; j=json.loads(args[2]); tool=j.get('tool',tool);j=j.get('args',j)
    else:
     tool=args[2] if args[1]=='call' else args[1];j=json.loads(args[args.index('--json')+1]) if '--json' in args else {}
    if tool=='prime_world':tool=j['op']
    if tool=='script':tool='recipes --show'
    if tool=='forward_context':tool+=' '+j.get('path','')
    if 'manual'in j:tool+='?'+str(j['manual'])
   except:tool=' '.join(args)[:36]
   r=d/f'reply-{i}'
   yield dict(i=i,op=tool,exit=item['exit'],seconds=item.get('seconds'),size=len(r.read_text()) if r.exists() else 0)
if __name__=='__main__':
 for n in range(1,30):
  R=list(rows(n))
  if R:print(n,' '.join('%s%s'%(r['op'], '…' if r['exit']==None else '!' if r['exit'] else '') for r in R))
