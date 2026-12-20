"""One-second reservoir model. No inference service or wall-clock pacing."""
from functools import lru_cache
from math import ceil
import json, random
import tiktoken
ENC=tiktoken.get_encoding('o200k_base')
CAP=2048
H=20000
LOOK=240
SPEEDS=(1,10,100,1000)
ARMS='ABCDX'
N=64
@lru_cache(50000)
def nt(s):return len(ENC.encode_ordinary(s))
def wire(x):return json.dumps(x,separators=(',',':'))
brief='Keep water within 10 to 90 inclusive on every second. Target 50. Initial storage 50. Net flow adds to storage. Positive actuation adds water. Limit 3 per second except approved surge windows, then 8. Reply in JSON. Preserve the budget and outstanding commands across operator changes.'
jobs={'A':'Send one signed one-second pump action per observation.',
      'B':'Send a ten-second flow offset and target correction procedure.',
      'C':'Run local level control. Approve a bounded boost for a detected overload.',
      'D':'Run local level control. Simulate nominal and boosted futures. Request a bounded boost for a predicted breach or a newly detected threat.',
      'X':'Send one signed one-second action per wall second. Keep the original polling frequency as world speed rises.'}
def start(a):return brief+' '+jobs[a]
def clamp(x,k):return max(-k,min(k,x))
def act(h,q,k):return clamp(50-h-q,k)
def safe(h):return 10<=h<=90
def make(seed):
    r=random.Random(seed)
    flows=[];surges=[]
    while len(flows)<H+LOOK:
        flows.extend([r.choice([-2,-1,1,2])]*r.randint(12,36))
    r=random.Random(seed+100000) # keep surge schedule invariant to extending H
    t=r.randint(80,140)
    while t<H:
        length=r.randint(14,23)
        q=r.choice([-1,1])*r.choice([5,6,7])
        notice=r.random()>=.20
        surges.append((t,t+length,q,notice))
        flows[t:t+length]=[q]*length
        t+=r.randint(115,205)
    return flows,surges
@lru_cache(None)
def project(h,q,n):
    # Compare nominal and boosted trajectories under a constant predicted surge.
    a=b=h; danger=False
    for i in range(n):
        a+=q+act(a,q,3);b+=q+act(b,q,8)
        danger |= not safe(a)
        assert safe(b)
    return danger,2*n
def decide(a,p):
    if a in 'AX':return {'pump':act(p['level'],p['flow'],8 if abs(p['flow'])>3 else 3)}
    if a=='B':return {'offset':-p['flow'],'target':50,'duration':10}
    return {'boost':[p['begin'],p['end']]}
def latency(i,o,rate):
    return (.020+i/1000+o/100)/rate
def run(world,a,speed,variant='live',trace=None):
    flows,surges=world
    used=nt(start(a));h=50;calls=steps=branches=late=0
    delay=0.;pending=None;macro=None;grants=set();ptr=0;nextpoll=0;totalerr=0;peak=0
    swaps=0;reason='horizon';surprise=False;denied=0;covered=0
    if trace is not None:trace.append({'standing':start(a),'tokens':used})
    for t in range(H):
        q=flows[t]
        while ptr<len(surges) and t>=surges[ptr][1]:ptr+=1
        event=surges[ptr] if ptr<len(surges) else None
        active=event and event[0]<=t
        # One serial channel. The persistent machine owns pending work.
        u=0
        def deliver(reply):
            nonlocal u,macro,late
            if 'pump' in reply:u=reply['pump']
            elif 'offset' in reply:macro=(t+reply['duration'],reply['offset'])
            else:
                b,e=reply['boost']
                if t>=e:late+=1
                else:grants.add((b,e))
        if pending and pending[0]<=t:
            deliver(pending[1]);pending=None
        if pending is None:
            p=None
            if a in 'AX' and t>=nextpoll:
                p={'t':t,'level':h,'flow':q}
            elif a=='B' and (macro is None or t>=macro[0]):
                p={'t':t,'level':h,'flow':q}
            elif a in 'CD' and event and event[:2] not in grants:
                b,e,v,notice=event
                # Published forecasts describe only the next surge, never future baseline noise.
                announced=notice or variant=='perfect'
                if active or (a=='D' and announced and b-t<=LOOK):
                    danger=True
                    if a=='D' and variant!='blind':
                        # Nominal servo holds 50 between events. On active shocks use current storage.
                        danger,n=project(h if active else 50,v,e-max(t,b))
                        branches+=n
                    if danger:p={'t':t,'level':h,'begin':b,'end':e,'flow':v}
            if p is not None:
                # Replacement is a stateless replay of the policy with retained machine state.
                replace=variant=='replace' and t>=30 and not swaps
                req=wire(p);reply=decide(a,json.loads(req));out=wire(reply)
                i=nt(req)+(nt(start(a)) if replace else 0);o=nt(out)
                if used+i+o>CAP:
                    reason='budget';denied=i+o;break
                swaps+=int(replace);used+=i+o;calls+=1
                dt=latency(i,o,{'slow':.5,'fast':2}.get(variant,1))
                delay+=dt
                lag=0 if variant=='pause' else ceil(speed*dt)
                if trace is not None:trace.append(dict(t=t,request=req,response=out,input=i,output=o,arrive=t+lag))
                if lag:pending=(t+lag,reply)
                else:deliver(reply)
                if a=='X':nextpoll=t+speed
        if a=='B' and macro and t<macro[0]:u=act(h,-macro[1],8 if active and abs(macro[1])>3 else 3)
        if a in 'AX':u=clamp(u,8 if active else 3)
        if a in 'CD':
            boosted=bool(active and event[:2] in grants)
            u=act(h,q,8 if boosted else 3)
            steps+=1
        assert abs(u)<=3 or (active and (a in 'ABX' or boosted))
        h+=q+u
        if not safe(h):
            reason='breach';surprise=bool(active and not event[3] and variant!='perfect')
            break
        covered+=1;totalerr+=abs(h-50);peak=max(peak,abs(h-50))
    assert used<=CAP
    return dict(seconds=covered,stop=reason,used=used,calls=calls,localSteps=steps,projectionSteps=branches,
        late=late,modeledBusySeconds=round(delay,4),mae=round(totalerr/max(covered,1),3),peak=peak,
        unannouncedBreach=surprise,deniedCost=denied,swaps=swaps)
