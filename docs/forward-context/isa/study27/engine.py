"""Study 27. Integer state, single-second ticks, deterministic discrete scheduler."""
import random,json,math,time
from functools import lru_cache
import tiktoken
enc=tiktoken.get_encoding('o200k_base')
N=8
CAP=2048
LEAD=8
SLOT=2 # model milliseconds
def wire(p):return json.dumps(p,separators=(',',':'))
@lru_cache(None)
def tokens(s):return len(enc.encode_ordinary(s))
brief='Dispatch each upstream gate at its specified tick. Approve an extra release of 3 units for a high reading, otherwise 0. Return tick, gate and release. Keep every downstream transfer in timestamp order.'
def create(seed):
    rng=random.Random(seed)
    events=[];total=tokens(brief);tick=12
    while True:
        gate=rng.randrange(4);high=rng.random()<.35
        req=wire(dict(at=tick,gate=gate,high=high))
        answer=wire(dict(at=tick,gate=gate,release=3 if high else 0))
        i=tokens(req);o=tokens(answer)
        if total+i+o>CAP:break
        total+=i+o
        events.append((tick,gate,3 if high else 0,math.ceil((20+i+10*o)/SLOT),req,answer))
        tick+=rng.randint(32,50)
    # Terminate at the next unfunded request. No free tail.
    H=tick-LEAD
    rain=[[rng.randrange(1,6) if r<4 else rng.randrange(2) for _ in range(H)] for r in range(N)]
    return events,H,rain,total
def graph(lag):
    # Each canal feeds a basin. The two inputs merge at the canal.
    return ((),(),(),(),((0,lag),(1,lag)),((2,lag),(3,lag)),((4,lag),),((5,lag),))
def reference(world,lag):
    events,H,rain,_=world
    orders={(t,g):v for t,g,v,*_ in events}
    hist=[[] for i in range(N)]
    storage=[24]*N
    for t in range(H):
        for i in range(N):
            received=0
            if t>=lag and i>=4:
                src={4:[0,1],5:[2,3],6:[4],7:[5]}[i]
                received=sum(hist[s][t-lag][1] for s in src)
            level=storage[i]+rain[i][t]+received
            release=min(level,level//6+orders.get((t,i),0))
            storage[i]=level-release
            hist[i].append((storage[i],release,received))
    return hist

def simulate(world,lag,arm,workers=2,guess=0,log=None):
    events,H,rain,total=world
    parents=graph(lag)
    hist=[[] for _ in range(N)]
    clock=[0]*N
    waits=checks=undo=rolls=descendants=wrong=late=0
    orders={};issued=0;pending=[];free=0;now=0
    gates=[[t for t,g,*_ in events if g==i]+[H] for i in range(N)]
    scheduled={(t,g) for t,g,*_ in events}
    barrier=arm in 'AB'
    # Fixed rate is calibrated to cover worst exchange within eight ticks.
    period=max(math.ceil(N/workers),math.ceil(max(e[3] for e in events)/LEAD))
    next_tick=0
    def invalidate(i,t):
        nonlocal undo,descendants
        n=clock[i]-t
        if n<=0:return
        if i>=4:descendants+=n
        undo+=n;del hist[i][t:];clock[i]=t
        if i<6:invalidate(4+i//2 if i<4 else i+2,t+lag)
    while True:
        while pending and pending[0][0]<=now:
            _,t,g,v=pending.pop(0)
            orders[t,g]=v
            assert gates[g].pop(0)==t
            if clock[g]>t:
                late+=1
                if v!=guess:
                    wrong+=1
                    if arm=='D':
                        rolls+=1;invalidate(g,t)
                        if log is not None:log.append(['rollback',now,t,g,clock.copy()])
                    else:assert arm=='X'
        if min(clock)==H and not pending:break
        if arm=='A' and min(clock)==max(clock) and now<next_tick:
            waits+=next_tick-now;now=next_tick;continue
        # External readings are immutable and arrive in time order. A replay
        # cannot re-bill or cancel these state-independent observations.
        while issued<len(events):
            t,g,v,d,_,_=events[issued]
            if (min(clock) if barrier else clock[g])<t-LEAD:break
            free=max(now,free)+d;pending.append((free,t,g,v));issued+=1
            if log is not None:log.append(['request',now,t,g,free])
        floor=min(clock)
        if barrier:
            if floor==H or (pending and floor>=pending[0][1]):
                waits+=pending[0][0]-now;now=pending[0][0];continue
            ready=[i for i in range(N) if clock[i]==floor]
            if len(ready)==N:next_tick=now+period
        else:
            ready=[]
            for i,t in enumerate(clock):
                if t==H:continue
                checks+=1
                if arm=='C' and t>=gates[i][0]:continue
                if arm!='X' and any(clock[p]<=t-d for p,d in parents[i]):continue
                ready.append(i)
            ready.sort(key=lambda i:(clock[i],i))
        if not ready:
            assert pending
            waits+=pending[0][0]-now;now=pending[0][0];continue
        for i in ready[:workers]:
            t=clock[i];incoming=0
            for p,d in parents[i]:
                if t>=d:
                    if clock[p]<=t-d:
                        assert arm=='X';incoming+=hist[p][-1][1] if hist[p] else 0
                    else:incoming+=hist[p][t-d][1]
            amount=(hist[i][-1][0] if hist[i] else 24)+rain[i][t]+incoming
            extra=orders.get((t,i),0)
            if guess and arm in 'DX' and (t,i) in scheduled and (t,i) not in orders:extra=guess
            out=min(amount,amount//6+extra)
            hist[i].append((amount-out,out,incoming));clock[i]+=1
        now+=1
    assert issued==len(events)
    return hist,dict(slots=now,waits=waits,checks=checks,rollback=rolls,replayed=undo,downstream=descendants,
        late=late,badGuess=wrong,period=period,work=N*H+undo)
