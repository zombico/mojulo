"""One resident per SQLite world. Calls are serialized by a local supervisor."""
import hashlib,json,sqlite3,math,secrets,os
from contextlib import contextmanager
from pathlib import Path
import bellwater as bw
from stand import ISA,host,install,load,require,seed,wire
S=bw.SEED

def model_id():
    paths=[bw.ROOT/n for n in ['seed.json','stand.py','runtime.py','bellwater.py']]
    paths.extend(sorted((bw.ROOT/'geometry').rglob('*.js')))
    paths.extend(sorted((bw.ROOT/'geometry').rglob('*.mjs')))
    digest=hashlib.sha256()
    for p in paths:digest.update(p.read_bytes())
    return digest.hexdigest()

@contextmanager
def transaction(db):
    db.execute('BEGIN IMMEDIATE')
    try:
        yield
        db.commit()
    except BaseException:
        db.rollback()
        raise

def connect(path):
    db=sqlite3.connect(path,timeout=30,isolation_level=None)
    db.row_factory=sqlite3.Row
    with transaction(db):
        if not db.execute("SELECT 1 FROM sqlite_master WHERE name='world'").fetchone():
            db.execute('CREATE TABLE world(singleton INTEGER PRIMARY KEY CHECK(singleton=1),data TEXT)')
            db.execute('CREATE TABLE pages(goal TEXT,cell INTEGER,pos INTEGER,code TEXT,PRIMARY KEY(goal,cell,pos)) WITHOUT ROWID')
            db.execute('CREATE TABLE skills(name TEXT PRIMARY KEY,weights TEXT)')
            db.execute('CREATE TABLE log(id INTEGER PRIMARY KEY,kind TEXT,receipt TEXT)')
            bw.index(db)
            program=seed()
            install(program,'review',list(ISA))
            state=dict(world=S['world'],stand=S['stand'],rev=0,weather=S['weather'],screen=S['screen'],
                       session=1,phase='asleep',program=program,pending=None,last=None,model=model_id(),
                       instance=secrets.token_hex(8))
            db.execute('INSERT INTO world VALUES(1,?)',(wire(state),))
            key=secrets.token_bytes(32)
            db.execute('CREATE TABLE authority(digest BLOB)')
            db.execute('INSERT INTO authority VALUES(?)',(hashlib.sha256(key).digest(),))
            record(db,'boot',public(state))
            # Exclusive creation prevents replacing an unrelated host key.
            with os.fdopen(os.open(str(path)+'.host',os.O_WRONLY|os.O_CREAT|os.O_EXCL,0o600),'wb') as f:
                f.write(key)
    return db

def read(db):
    return json.loads(db.execute('SELECT data FROM world WHERE singleton=1').fetchone()[0])
def public(s):
    return {k:s[k]for k in ('world','stand','rev','session','phase','weather','screen','pending')} | {'reviews':s['program']['runs']}
def record(db,kind,result):
    db.execute('INSERT INTO log(kind,receipt) VALUES(?,?)',(kind,wire(result)))
def store(db,s,kind,result):
    db.execute('UPDATE world SET data=? WHERE singleton=1',(wire(s),))
    record(db,kind,result)
    return result
def invalidate(s):
    s.update(last=None,pending=None,phase='asleep')
def catalog(db):
    return dict(goals=list(bw.GOALS),installed={k:json.loads(v)for k,v in db.execute('SELECT * FROM skills ORDER BY name')},
                weights=['weakest rain bearing','view','speech clear','speech blocked'],minimum=S['minimum'],max_checks=S['maximum'])
def proposal(db,s,goal,limit,live):
    measure,bound=live
    _,utility=bw.ranking(db,goal)
    before=measure(s['screen'])
    result=bw.search(db,s['weather'],goal,limit,measure,bound)
    result.update(goal=goal,rev=s['rev'],before=before,session=s['session'])
    if result['status']=='RECOMMEND':
        def rank(x):return (min(x[:3])>=S['minimum'],utility(x))
        adapter=dict(name=s['world'],state=s['screen'],rev=s['rev'],tick=s['session'],
                     assess=measure,rank=rank,propose=lambda _: (result['code'],result['checks']))
        (_,run),_=host(adapter)[0](object(),ISA,4)
        report=run(s['program'],'review')
        require(report['after']==result['rays'] and rank(report['after'])[0],'instrument mismatch')
        if not report['better']:
            result.update(status='KEEP',code=s['screen'],rays=before)
    return result
def review(db,s,goal,limit):
    require(type(limit)==int and 1<=limit<=S['maximum'],'budget')
    key=[s['session'],s['rev'],goal,limit]
    if s['last'] and s['last']['key']==key:
        return dict(status='SUPPRESSED',checks=0,previous=s['last']['result'])
    if not goal or not isinstance(goal,str):return dict(status='ASK_WIELDER',checks=0)
    if not bw.ranking(db,goal)[0]:return dict(status='NEED_CAPABILITY',goal=goal,checks=0)
    require(s['pending'] is None,'resolve the pending proposal first')
    live=bw.instruments(bw.geometry(dict(weather=[s['weather']]))[0])
    result=proposal(db,s,goal,limit,live)
    if result['status']=='RECOMMEND':
        result['ticket']=s['instance']+'-'+str(db.execute('SELECT coalesce(max(id),0)+1 FROM log').fetchone()[0])
        s['pending']=result
        s['phase']='awaiting'
    else:s['phase']='asleep'
    s['last']=dict(key=key,result=result)
    return store(db,s,'review',result)
def resolve(db,s,ticket,accept):
    p=s['pending']
    require(p and ticket==p['ticket'] and p['session']==s['session'] and p['rev']==s['rev'],'stale ticket')
    if accept:
        before,after=bw.geometry(dict(weather=s['weather'],verify=[s['screen'],p['code']]))[0]
        require(before==p['before'] and after==p['rays'],'mesh verification failed')
        _,utility=bw.ranking(db,p['goal'])
        require(min(after[:3])>=S['minimum'] and (min(before[:3])<S['minimum'] or utility(after)>utility(before)),'no improvement')
        s.update(screen=p['code'],rev=s['rev']+1)
    invalidate(s)
    result=dict(status='PUBLISHED' if accept else 'DECLINED',ticket=ticket,screen=s['screen'],rev=s['rev'])
    return store(db,s,'resolve',result)
def execute(db,cmd,args,supervisor=None,session=None):
    with transaction(db):
        s=read(db)
        if cmd=='status':return public(s)
        if cmd=='catalog':return catalog(db)
        if cmd=='log':return [dict(id=i,kind=k,receipt=json.loads(r))for i,k,r in db.execute('SELECT * FROM log ORDER BY id DESC LIMIT 12')]
        require(s['model']==model_id(),'engine or fixture changed. Rebuild into a new database.')
        require(session==s['session'],'expired session')
        if cmd in ('publish','decline','handoff','weather'):
            require(supervisor is not None,'host grant required')
            digest=db.execute('SELECT digest FROM authority').fetchone()[0]
            require(secrets.compare_digest(hashlib.sha256(supervisor).digest(),digest),'wrong host grant')
        if cmd=='review':return review(db,s,args[0] if args else None,int(args[1])if len(args)>1 else S['maximum'])
        if cmd=='install':
            name,*values=args
            w=list(map(float,values))
            require(name.isascii() and name.isalpha() and len(name)<=32 and name not in bw.GOALS,'name')
            require(len(w)==4 and all(math.isfinite(x) and 0<=x<=100 for x in w) and abs(sum(w)-100)<1e-8,'weights')
            db.execute('INSERT INTO skills VALUES(?,?)',(name,wire(w)))
            return store(db,s,cmd,dict(installed=name,weights=w))
        if cmd=='weather':
            w=list(map(float,args));bw.validate_weather(w)
            if s['weather']==w:return dict(status='SUPPRESSED',checks=0)
            invalidate(s);s.update(weather=w,rev=s['rev']+1,phase='pending')
            return store(db,s,cmd,public(s))
        if cmd=='handoff':
            invalidate(s);s['session']+=1
            return store(db,s,cmd,public(s))
        if cmd in ('publish','decline'):return resolve(db,s,args[0],cmd=='publish')
        raise ValueError('unknown command')
