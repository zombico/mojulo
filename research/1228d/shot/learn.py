"""Numerical search. No image, browser, renderer or previous stage code imported."""
import json,math,hashlib
from pathlib import Path as P
import numpy as np
def dump(n,obj):P(n+'.json').write_text(json.dumps(obj,indent=2,allow_nan=False))
world=json.load(open('A2.json'))
K=['heave','roll','pitch']
goal=np.array([.73,math.radians(5),math.radians(4)])
times=np.array([.21,.18,.24])
weight=np.array([1,.76,.57])
base=np.zeros((3,37));base[0]=world['baseline']
# Body-relative spring modes. World-X is reversed by the half-turn about yaw.
loads=np.array([world['axis'][1],-world['mount']*world['axis'][1],world['axis'][2]])
def simulate(bank,scale=1):
 x=np.zeros(3);v=x.copy();path=[x.copy()]
 w,z,a=np.array([bank[k] for k in K]).T
 step=1/240
 for j in range(1,289):
  t=j*step
  pulse=(math.exp(-16*t)-math.exp(-65*t))/(1/16-1/65)
  v+=step*(scale*a*loads*pulse-2*w*z*v-w*w*x)
  x+=step*v
  if j%8==0:
   s=max(0,min(1,(t-.97)/.23))
   path.append(x*(1-s*s*(3-2*s)))
 return np.array(path).T
def measure(q):
 p=q+base
 peak=p.max(axis=1)
 at=p.argmax(axis=1)/30
 settle=np.max(abs(p[:,26:]),axis=1)/goal
 rebound=np.maximum(0,-p.min(axis=1))/goal
 loss=((peak/goal-1)**2+.22*((at-times)/times)**2+4*np.maximum(0,rebound-.14)**2+8*np.maximum(0,settle-.03)**2)
 ok=(abs(peak/goal-1)<.06)&(abs(at-times)<.055)&(rebound<=.14)&(settle<=.03)
 return {k:dict(peak=float(peak[i]),time=float(at[i]),tail=float(settle[i]),rebound=float(rebound[i]),error=float(loss[i]*weight[i]),sleep=bool(ok[i])) for i,k in enumerate(K)}
def start():return {k:[9,.65,0] for k in K}
def retired(m):return [k for k in K if m[k]['sleep']]
def choose(m):return max((k for k in K if k not in retired(m)),key=lambda k:m[k]['error'],default=None)
def calibrate(bank,k,origin):
 i=K.index(k); observations=[]
 # Learn the actual unit response of each candidate spring from a test pulse.
 # Estimate gain from the measured response at the requested peak.
 for omega in [6.4,8.75,11.1]:
  for zeta in [.52,.67,.83]:
   probe={**bank,k:[omega,zeta,1.]}
   trace=simulate(probe)[i]
   # Fit gain to a crest above the baseline. Bisection solves the peak constraint on the interpolated trace.
   lo,hi=0,20
   for _ in range(26):
    a=(lo+hi)/2
    if max(base[i]+a*trace)>goal[i]:hi=a
    else:lo=a
   forecast=origin.copy();forecast[i]=trace*a
   result=measure(forecast)[k]
   observations.append(dict(test=probe[k],estimated_gain=a,unit_peak=float(max(trace)),predicted=result))
 pick=min(observations,key=lambda o:o['predicted']['error'])
 cand={**bank,k:[*pick['test'][:2],pick['estimated_gain']]}
 actual=simulate(cand)
 obs=measure(actual)
 assert abs(obs[k]['peak']-pick['predicted']['peak'])<1e-7
 return cand,actual,observations
def moves(q):
 return [dict(zip(K,map(float,q[:,i-18] if 18<=i<=54 else np.zeros(3)))) for i in range(76)]
def run(control=False):
 b=start();q=np.zeros_like(base);history=[]
 for turn in [3,4,5]:
  before=measure(q)
  eligible=measure(np.zeros_like(base)) if control else before
  k=choose(eligible)
  if k is None:break
  cand,z,tests=calibrate(b,k,q)
  improved=measure(z)[k]['error']<before[k]['error']
  if improved:q,b=z,cand
  after=measure(q)
  log=dict(turn=turn,selected=k,prior=before,observations=tests,evaluations=len(tests)+1,accepted=improved,bank=b,after=after,dormant=retired(after),remaining=choose(after))
  history.append(log)
  if not control:
   print(turn,k,b[k],after[k],'now dormant',retired(after))
   dump('A'+str(turn),dict(log=log,play=moves(q)))
   # Cold handoff. Carry only the physical settings and trace, no private optimiser state.
   restored=json.load(open('A'+str(turn)+'.json'))
   b=restored['log']['bank'];q=np.array([[p[k] for p in restored['play'][18:55]] for k in K])
 return history
if __name__=='__main__':
 h=run();blank=run(True)
 b=h[-1]['bank'];x=simulate(b)
 wake={}
 for i,k in enumerate(K):
  broken=x.copy();broken[i]*=.55
  wake[k]=choose(measure(broken))
 stress={str(s):measure(simulate(b,s)) for s in [.85,1.,1.15]}
 print('wake',wake)
 dump('checks',dict(wake=wake,stress=stress,forget_prior=[r['selected'] for r in blank],forget_remaining=blank[-1]['remaining'],predetermined='Same final settings if all three independent coordinates are calibrated once in fixed order.'))
