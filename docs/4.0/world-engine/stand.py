"""Stand/1. A cooperative single-host interpreter. The host owns all effects."""
import json,re
from copy import deepcopy

ISA=('observe','propose','check','report')
VERSION='stand/1'
def wire(x):return json.dumps(x,sort_keys=True,separators=(',',':'),allow_nan=False)
def require(ok,err):
    if not ok:raise ValueError(err)
def seed():
    return dict(version=VERSION,abilities={},runs=0)
def install(s,name,ops):
    require(isinstance(name,str) and re.fullmatch('[a-z]{1,20}',name) and name not in s['abilities'],'name')
    require(isinstance(ops,list) and 0<len(ops)<=len(ISA) and tuple(ops)==ISA[:len(ops)],'program')
    s['abilities'][name]=ops.copy()
def load(blob):
    data=json.loads(blob)
    require(isinstance(data,dict) and set(data)==set(seed()) and data['version']==VERSION,'schema')
    require(type(data['runs']) is int and data['runs']>=0 and isinstance(data['abilities'],dict),'format')
    s=seed();s['runs']=data['runs']
    for k,v in data['abilities'].items():install(s,k,v)
    return s
def pin(w):return [w['name'],w['rev'],w['tick'],deepcopy(w['state'])]
def host(w,caps=ISA):
    # Only the trusted supervisor holds bind, revoke, suspend, and seal.
    active=None
    def revoke():
        nonlocal active
        active=None
    def bind(wielder,rights,limit,resume=None):
        nonlocal active
        require(type(limit)is int and limit>=0,'budget')
        key=object()
        r=dict(parent=pin(w),trace=[]) if resume is None else deepcopy(resume)
        require(set(r)=={'parent','trace'} and r['parent']==pin(w),'stale')
        # Resume only host-owned snapshots. Replay in a separate verification pass.
        require(isinstance(r['trace'],list) and len(r['trace'])<=len(ISA),'trace')
        rights=frozenset(rights)
        def guard():
            require(active is key,'revoked')
            require(pin(w)==r['parent'],'stale')
        def preflight(ops):
            guard()
            require(all(o in caps for o in ops),'missing')
            require(all(o in rights for o in ops),'denied')
            require(len(ops)<=limit,'budget')
        def call(op):
            t=r['trace'];i=len(t)
            guard()
            require(i<len(ISA) and ISA[i]==op,'sequence')
            preflight(ISA[:i+1])
            x=r['parent'][3]
            if i==0:y=dict(before=w['assess'](x))
            if i==1:
                v,n=w['propose'](deepcopy(x))
                y=dict(candidate=v,samples=n)
            if i==2:
                q=w['assess'](t[1]['candidate'])
                y=dict(after=q,better=w['rank'](q)>w['rank'](t[0]['before']))
            if i==3:y=dict(world=w['name'],revision=w['rev'],tick=w['tick'],**t[0],**t[1],**t[2])
            t.append(deepcopy(y))
            return deepcopy(y)
        def run(s,ability):
            guard()
            plan=load(wire(s))['abilities'].get(ability)
            require(plan is not None,'ability')
            preflight(plan)
            require(len(r['trace'])<len(plan),'done')
            for op in plan[len(r['trace']):]:out=call(op)
            s['runs']+=1
            return out
        def suspend():
            guard();revoke()
            return deepcopy(r)
        def seal(owner):
            guard()
            require(owner is wielder and 'publish' in rights,'denied')
            require(len(r['trace'])==4 and r['trace'][3]['better'],'unverified')
            w.update(state=deepcopy(r['trace'][1]['candidate']),rev=w['rev']+1)
            revoke()
        active=key
        return (call,run),(seal,suspend)
    return bind,revoke

def verified_resume(w,snapshot):
    # Never accept a candidate from disk as authoritative.
    require(snapshot['parent']==pin(w),'stale')
    bind,_=host(w)
    (call,_),(_,suspend)=bind(object(),ISA,4)
    for op in ISA[:len(snapshot['trace'])]:call(op)
    rebuilt=suspend()
    require(wire(rebuilt)==wire(snapshot),'tampered')
    return rebuilt
