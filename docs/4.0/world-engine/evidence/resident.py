"""Bellwater residency. The supervisor owns this connection and all publication."""
from stand import *
import sqlite3
from pathlib import Path
from contextlib import contextmanager
WORLD='Bellwater'
SITE='pavilion'
WIND='1.8,25,-0.22'
START='000000010101'
CODES=['110011001100',START,'100111211112','020100000010','020001010010']
SQL='SELECT payload FROM history WHERE world=? AND epoch=? AND wind=? AND code=? ORDER BY seq DESC LIMIT 1'
def connect(file):
    db=sqlite3.connect(file,timeout=5,isolation_level=None)
    db.row_factory=sqlite3.Row
    return db
@contextmanager
def tx(db):
    db.execute('BEGIN IMMEDIATE')
    try:
        yield
        db.commit()
    except BaseException:
        db.rollback()
        raise
def row(db):
    return dict(db.execute('SELECT * FROM resident WHERE world=?',(WORLD,)).fetchone())
def create(db,n):
    db.executescript("""
    CREATE TABLE resident(world TEXT PRIMARY KEY,identity TEXT UNIQUE,seed TEXT,rev INTEGER,
      local INTEGER,epoch INTEGER,wind TEXT,screen TEXT,phase TEXT,lease INTEGER,
      checkpoint TEXT,report TEXT);
    CREATE TABLE history(seq INTEGER PRIMARY KEY,world TEXT,epoch INTEGER,wind TEXT,code TEXT,payload TEXT);
    CREATE INDEX latest ON history(world,epoch,wind,code,seq DESC);
    """)
    s=seed();install(s,'review',list(ISA))
    rays=json.loads(Path('fixtures/rays.json').read_text())
    entries=[(w,k,wire(dict(code=k,rays=v))) for w,sub in rays.items()for k,v in sub.items()]
    with tx(db):
        db.execute("INSERT INTO resident VALUES(?,?,?,0,0,1,?,?,'asleep',0,NULL,NULL)",(WORLD,'bellwater/stand/1',wire(s),'1,0,0',START))
        db.executemany('INSERT INTO history VALUES(?,?,?,?,?,?)',((i,WORLD,1,*entries[(i-1)%len(entries)]) for i in range(1,n+1)))
def event(db,topic,value):
    # Host subscription filter. Dormant Stand executes no instructions.
    if topic not in ('wind','geometry','plaza'):return False
    with tx(db):
        if topic=='plaza':
            db.execute('UPDATE resident SET rev=rev+1 WHERE world=?',(WORLD,))
            return False
        field='wind' if topic=='wind' else 'epoch'
        if db.execute('SELECT '+field+' FROM resident WHERE world=?',(WORLD,)).fetchone()[0]==value:return False
        db.execute('UPDATE resident SET '+field+"=?,rev=rev+1,local=local+1,phase='pending',checkpoint=NULL,report=NULL,lease=lease+1 WHERE world=?",(value,WORLD))
        return True
def attach(db):
    with tx(db):
        r=row(db);require(r['phase'] in ('pending','paused','awake'),'no interrupt')
        db.execute("UPDATE resident SET phase='awake',lease=lease+1 WHERE world=?",(WORLD,))
        return r['lease']+1
def readset(db,r,full=False):
    seen=0;size=0;items={}
    def add(raw):
        nonlocal seen,size
        seen+=1;size+=len(raw.encode())
        return json.loads(raw)
    prefix=(WORLD,r['epoch'],r['wind'])
    if full:
        archive=db.execute('SELECT epoch,wind,code,payload FROM history WHERE world=? ORDER BY seq',(WORLD,)).fetchall()
        for epoch,wind,k,raw in archive:
            x=add(raw)
            if (WORLD,epoch,wind)==prefix and k in CODES:items[k]=x['rays']
    else:
        for k in CODES:
            found=db.execute(SQL,(*prefix,k)).fetchone()
            require(found is not None,'missing evidence')
            x=add(found[0]);require(x['code']==k,'bad evidence')
            items[k]=x['rays']
    require(len(items)==len(CODES),'missing evidence')
    return items,dict(rows=seen,payload_bytes=size)
def adapter(r,items):
    # This wake concerns crosswind shelter. Keep at least 80% view, maximize rain, then view.
    def rank(v):return v[1]>=1056,v[0],v[1]
    def propose(x):return max(CODES,key=lambda k:rank(items[k])),len(CODES)
    return dict(name=WORLD,rev=r['local'],tick=r['epoch'],state=r['screen'],
                propose=propose,assess=items.__getitem__,rank=rank)
def invoke(db,lease,mode='review',full=False):
    with tx(db):
        r=row(db);require(r['lease']==lease and r['phase']=='awake','expired')
        require(mode in ('pause','review'),'denied')
        items,m=readset(db,r,full);w=adapter(r,items);s=load(r['seed'])
        snap=verified_resume(w,json.loads(r['checkpoint'])) if r['checkpoint'] else None
        (call,run),(_,suspend)=host(w)[0](object(),ISA,4,snap)
        if mode=='pause':
            require(snap is None,'paused')
            call('observe');call('propose')
            db.execute("UPDATE resident SET checkpoint=?,phase='paused',lease=lease+1 WHERE world=?",(wire(suspend()),WORLD))
            return dict(phase='paused',usage=m)
        result=run(s,'review')
        receipt=dict(report=result,usage=m,resumed=bool(snap),replayed=2 if snap else 0,
                     prior=r['screen'],measure_order=['rain blocked /351','view clear /1320','speech blocked /234'])
        db.execute("UPDATE resident SET seed=?,phase='awaiting',report=?,checkpoint=NULL,lease=lease+1 WHERE world=?",(wire(s),wire(result),WORLD))
        return receipt
def decide(db,expected,accept):
    # Supervisor only. Compare the exact reviewed proposal under the same transaction.
    with tx(db):
        r=row(db);require(r['phase']=='awaiting' and r['report']==wire(expected),'stale')
        if accept:
            require(expected['better'] and expected['revision']==r['local'] and expected['tick']==r['epoch'],'unverified')
            db.execute('UPDATE resident SET screen=?,rev=rev+1,local=local+1 WHERE world=?',(expected['candidate'],WORLD))
        db.execute("UPDATE resident SET phase='asleep',report=NULL,lease=lease+1 WHERE world=?",(WORLD,))
