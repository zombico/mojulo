from pathlib import Path
import json,sys,subprocess
def load(role):
 d=json.loads(Path(role+'/settlement.json').read_text())['data']
 return d['site']
def paths(s,tide):
 v={p['id']:p['z'] for p in s['points']}
 g={k:[] for k in v}
 for a,b,h in s['paths']:
  if min(h,v[a],v[b])>tide:
   g[a].append(b);g[b].append(a)
 goals=[p['id'] for p in s['points'][1:3]]
 dest=s['trip'][1]
 win=set()
 def visit(seq):
  if seq[-1]==dest and set(goals)<=set(seq):
   win.add(tuple(seq));return
  if len(seq)<=8:
   for n in g[seq[-1]]:visit(seq+[n])
 visit([s['trip'][0]])
 return win,goals
def analyze(s,t):
 w,g=paths(s,t)
 ordered=sorted(w,key=lambda p:(len(p),p))
 return dict(count=len(w),best=len(ordered[0])-1 if w else None,orders=[next((p for p in ordered if p.index(a)<p.index(b)),None) for a,b in [g,g[::-1]]])
if __name__=='__main__':
 prev=None
 for r in sys.argv[1:]:
  s=load(r)
  print(r,s['name'])
  for t in [0,2,3,4]:
   w,_=paths(s,t);print(t,analyze(s,t))
   if prev:
    z,_=paths(prev,t);print('lost',len(z-w),'new',len(w-z))
  prev=s
