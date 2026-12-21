"""Persist the evening once. Each accepted revision changes only its dependent rows."""
import sys,json,sqlite3,hashlib
from events import root,crossing
for stage in ('4k','4l'):sys.path.insert(0,str(root.parent/('world-alpha'+stage)))
import reviser,propagation

def pack(x):return json.dumps(x,sort_keys=True,separators=(',',':'))
def version():
    from pathlib import Path
    return [hashlib.sha256(Path(f).read_bytes()).hexdigest() for f in (__file__,reviser.__file__,propagation.__file__)]

def init(db):
    from desk import directory,history,ref,archive
    cache=propagation.checkpoint(directory(),history,ref.public(archive()))
    laws=json.loads((root.parent/'world-alpha4l'/'patch.json').read_text())
    outputs=propagation.execute(cache,laws,'full')[0]
    db.executescript("""
    CREATE TABLE base(rev INTEGER,context TEXT);
    CREATE TABLE leaves(i INTEGER PRIMARY KEY,site TEXT,t INTEGER,ticket TEXT,current TEXT,stamp INTEGER);
    CREATE UNIQUE INDEX scope ON leaves(site,t);
    CREATE TABLE posting(site TEXT,depends TEXT,t INTEGER,i INTEGER,PRIMARY KEY(site,depends,t));
    CREATE TABLE policies(id TEXT PRIMARY KEY,start INTEGER,end INTEGER,body TEXT);
    CREATE INDEX expiration ON policies(end);
    CREATE TABLE memo(i INTEGER,k TEXT,value TEXT,PRIMARY KEY(i,k));
    CREATE TABLE journal(rev INTEGER PRIMARY KEY,receipt TEXT);
    """)
    ctx={k:cache[k] for k in ('places','history')}
    ctx.update(laws=laws,version=version())
    db.execute('insert into base values(0,?)',(pack(ctx),))
    for i,(t,out) in enumerate(zip(cache['tickets'],outputs)):
        s=t['site']
        db.execute('insert into leaves values(?,?,?,?,?,0)',(i,s,t['time'],pack(t),pack(out)))
        if t['online']:
            deps=list(t['requests'])
            if ctx['places'][s]['plaque']=='route':deps.append('fog')
            for dep in deps:db.execute('insert into posting values(?,?,?,?)',(s,dep,t['time'],i))
        db.execute('insert into memo values(?,?,?)',(i,key(t,[]),pack(out)))
    db.commit()

def check(p,rev,places):
    if not p['sites'] or not set(p['sites'])<=set(places) or not 0<=p['lo']<=p['hi']<=30 or p['end']<rev:
        raise ValueError('bad scope or lifetime')
    f=p['field']
    if f=='rank' and p['prefer'] in list('FTVG'):return
    if f=='privacy' and p['sites']=='P' and set(p['block'])<=set('clear expired active confirmation unknown'.split()):return
    if f=='reading' and ((p['name']=='fog' and type(p['value']) is bool) or
       (p['name']=='privacy' and p['value'] in 'clear expired active confirmation unknown'.split())):return
    raise ValueError('invalid policy')

def dependents(db,p):
    field=p['field']
    dep=p['prefer'] if field=='rank' else 'fog' if p.get('name')=='fog' else 'F'
    return {i for s in p['sites'] for i, in db.execute(
        'select i from posting where site=? and depends=? and t between ? and ?',(s,dep,p['lo'],p['hi']))}

def binding(t,rules):
    return [p for p in rules if t['site'] in p['sites'] and p['lo']<=t['time']<=p['hi']]

def effective(t,local):
    return dict(t,**{p['name']:p['value'] for p in local if p['field']=='reading'})

def key(t,local):
    # Identity is checked against current lifetimes before looking up a reusable value.
    # Frozen inputs are implicit in the per-database row ID.
    a=effective(t,local)
    return pack([a['privacy'],a['fog'],[sorted(p['block']) for p in local if p['field']=='privacy'],
                 [p['prefer'] for p in local if p['field']=='rank']])

def compute(ctx,rows,rules):
    laws=ctx['laws']+[dict(p,**{'from':p['lo'],'to':p['hi']}) for p in rules if p['field']=='privacy']
    tickets=[effective(t,binding(t,rules)) for t in rows]
    out=[propagation.menu(ctx['places'],t,laws)+[None] for t in tickets]
    propagation.decide(dict(ctx,tickets=tickets),laws,out,list(range(len(out))))
    for t,o in zip(tickets,out):
        for p in binding(t,rules):
            if p['field']=='rank' and p['prefer'] in o[0]:o[2]=p['prefer']
    return out

def advance(db,base,add):
    with db:
        db.execute('begin immediate')
        head,data=db.execute('select * from base').fetchone()
        if head!=base:raise ValueError('obsolete revision')
        ctx=json.loads(data)
        if ctx['version']!=version():raise ValueError('provider changed')
        rev=head+1
        retiring=[json.loads(s) for s, in db.execute('select body from policies where end=?',(head,))]
        dirty=set()
        for p in add:check(p,rev,ctx['places'])
        for p in retiring+add:
            dirty.update(dependents(db,p))
        for p in add:
            db.execute('insert into policies values(?,?,?,?)',(p['id'],rev,p['end'],pack(p)))
        active=[json.loads(s) for s, in db.execute('select body from policies where end>=? order by start,rowid',(rev,))]
        pending=[]; found={}; prior={}
        for i in sorted(dirty):
            t,b=db.execute('select ticket,current from leaves where i=?',(i,)).fetchone()
            t=json.loads(t); prior[i]=json.loads(b)
            k=key(t,binding(t,active))
            hit=db.execute('select value from memo where i=? and k=?',(i,k)).fetchone()
            if hit:found[i]=json.loads(hit[0])
            else:pending.append((i,t,k))
        hits=sorted(found)
        for (i,t,k),value in zip(pending,compute(ctx,[x[1] for x in pending],active),strict=True):
            db.execute('insert into memo values(?,?,?)',(i,k,pack(value)))
            found[i]=value
        changes=[]
        for i,value in found.items():
            if prior[i]!=value:
                changes.append([i,prior[i],value])
                db.execute('update leaves set current=?,stamp=? where i=?',(pack(value),rev,i))
        receipt=dict(rev=rev,add=[p['id'] for p in add],expired=[p['id'] for p in retiring],
                     active=[p['id'] for p in active],hits=hits,misses=[i for i,t,k in pending],changes=changes)
        db.execute('insert into journal values(?,?)',(rev,pack(receipt)))
        db.execute('update base set rev=?',(rev,))
        return receipt
