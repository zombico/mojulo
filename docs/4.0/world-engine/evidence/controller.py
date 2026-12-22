"""Local MMU, verified recommendations, advisory interrupts."""
from addresses import *
from resident import *
from math import isfinite
def init(db):
    setup(db)
    db.executescript("""
    CREATE TABLE pages(goal TEXT,cell INTEGER,pos INTEGER,id INTEGER,PRIMARY KEY(goal,cell,pos)) WITHOUT ROWID;
    CREATE TABLE skills(name TEXT PRIMARY KEY,weights TEXT);
    CREATE TABLE requests(key TEXT PRIMARY KEY,receipt TEXT);
    """)
    # Directory build is offline. Alternate utility, shelter and diverse layouts after page one.
    with tx(db):
        for b,obs in enumerate(read('archive')):
            robust=sorted(range(256),key=lambda k:(-min(obs[k][:3]),-sum(obs[k][:3]),k))
            shuffle=list(range(256));random.Random(39000+b).shuffle(shuffle)
            for g in goals:
                bygoal=sorted(range(256),key=lambda i:-utility(obs[i],g))
                ids=dict.fromkeys(bygoal[:8])
                for trio in zip(robust,shuffle,bygoal):
                    for i in trio:ids[i]=None
                assert len(ids)==256
                db.executemany('INSERT INTO pages VALUES(?,?,?,?)',[(g,b,q,b*256+i)for q,i in enumerate(ids)])
def teach(db,name,weights):
    require(name.isalpha() and name.isascii() and name not in goals and len(name)<=32,'name')
    require(len(weights)==4 and all(type(x) in (float,int) and isfinite(x) and 0<=x<=100 for x in weights) and abs(sum(weights)-100)<1e-8,'weights')
    db.execute('INSERT INTO skills VALUES(?,?)',(name,wire(weights)))
def scorer(db,g):
    if g in goals:return g,lambda x:utility(x,g)
    item=db.execute('SELECT weights FROM skills WHERE name=?',(g,)).fetchone()
    if not item:return None,None
    a,b,c,d=json.loads(item[0])
    return ('listen' if c>d else 'private' if d>c else 'shelter'),lambda x:(a*min(x[:3])/117+b*x[3]/1320+c*(234-x[4])/234+d*x[4]/234)/100
def page(db,w,directory,start,end):
    b=min(range(len(train)),key=lambda i:distance(w,train[i]))
    rows=db.execute('SELECT e.id,e.payload FROM pages p JOIN episodes e ON e.id=p.id WHERE p.goal=? AND p.cell=? AND p.pos>=? AND p.pos<? ORDER BY p.pos',(directory,b,start,end)).fetchall()
    require(len(rows)==end-start,'incomplete page')
    return [(i%256,len(v))for i,v in rows]
def search(db,w,g,probe,limit=64,fixed=False,floor=94,upper=None):
    require(1<=limit<=256 and 0<=floor<=117,'limits')
    if not isinstance(g,str):return dict(status='ASK_WIELDER',checks=0)
    directory,score=scorer(db,g)
    if not score:return dict(status='NEED_CAPABILITY',checks=0)
    hits={};seen=set();trace=[];size=0
    while len(seen)<limit:
        end=min(limit,max(8,2*len(seen)))
        for i,cost in page(db,w,directory,len(seen),end):
            assert i not in seen
            seen.add(i);size+=cost
            x=probe(i)
            if min(x[:3])>=floor:hits[i]=x
        trace.append([end,len(hits)])
        if hits and not fixed:break
        if not hits and end==8 and upper:
            bound=upper(w)
            if min(bound)<floor:
                return dict(checks=end,payload=size,trace=trace,status='INFEASIBLE',proof=bound)
    result=dict(checks=len(seen),payload=size,trace=trace)
    if not hits:return dict(**result,status='INFEASIBLE' if len(seen)==len(codes) else 'INSUFFICIENT_EVIDENCE')
    i=max(hits,key=lambda k:score(hits[k]))
    return dict(**result,status='RECOMMEND',code=codes[i],rays=hits[i],score=score(hits[i]))
def dispatch(db,lease,goal,probe,limit=64,upper=None):
    with tx(db):
        r=row(db);require(r['phase']=='awake' and r['lease']==lease,'expired')
        require(r['epoch']==1,'missing geometry')
        key=wire([r['local'],goal,limit,bool(upper)])
        cached=db.execute('SELECT receipt FROM requests WHERE key=?',(key,)).fetchone()
        if cached:
            db.execute("UPDATE resident SET phase='asleep',lease=lease+1 WHERE world=?",(WORLD,))
            return dict(status='SUPPRESSED',checks=0)
        w=json.loads(r['wind'])
        result=search(db,w,goal,probe,limit,upper=upper)
        if result['status'] in ('ASK_WIELDER','NEED_CAPABILITY'):return result
        s=load(r['seed'])
        if result['status']=='RECOMMEND':
            # The Stand verifies the shortlisted winner against the measured constraints.
            def assess(code):return 0 if code is None else min(result['rays'][:3])
            adapter=dict(name=WORLD,state=None,rev=r['local'],tick=r['epoch'],assess=assess,rank=float,propose=lambda _: (result['code'],result['checks']))
            (_,run),_=host(adapter)[0](object(),ISA,4)
            check=run(s,'review')
            require(check['after']>=94 and check['better'],'floor')
        db.execute('INSERT INTO requests VALUES(?,?)',(key,wire(result)))
        db.execute("UPDATE resident SET seed=?,phase='asleep',lease=lease+1 WHERE world=?",(wire(s),WORLD))
        return result
def interrupt(db,w,g,probe,limit=64,upper=None):
    require(1<=limit<=64,'limit')
    event(db,'wind',wire(w))
    r=row(db)
    if r['phase']=='asleep':
        if db.execute('SELECT 1 FROM requests WHERE key=?',(wire([r['local'],g,limit,bool(upper)]),)).fetchone():return dict(status='SUPPRESSED',checks=0)
        db.execute("UPDATE resident SET phase='pending' WHERE world=?",(WORLD,))
    return dispatch(db,attach(db),g,probe,limit,upper)
