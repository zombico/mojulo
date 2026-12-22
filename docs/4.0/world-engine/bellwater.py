"""World-specific instruments and derived MMU directory."""
from pathlib import Path
import json,subprocess,random,math
from stand import require,wire
ROOT=Path(__file__).resolve().parent
SEED=json.loads((ROOT/'seed.json').read_text())
CODES=SEED['codes']
GOALS=('shelter','listen','private')
def geometry(request):
    process=subprocess.run(['node',str(ROOT/'geometry/live.mjs')],input=wire(request),
                           text=True,capture_output=True,timeout=180)
    if process.returncode:raise RuntimeError(process.stderr[:350])
    return [json.loads(x) for x in process.stdout.splitlines()]
def instruments(rows):
    masks=[[int(n,16) for n in row] for row in rows]
    require(len(masks)==25 and all(len(r)==5 for r in masks),'geometry')
    def union(parts):
        v=masks[0].copy()
        for k in parts:
            for i,n in enumerate(masks[k]):v[i]|=n
        return [x.bit_count() for x in v]
    def measure(code):
        result=union(2*j+int(c) for j,c in enumerate(code) if c!='0')
        result[3]=1320-result[3]
        return result
    return measure,lambda:union(range(1,25))[:3]
def validate_weather(w):
    require(len(w)==3 and all(math.isfinite(x) and lo<=x<=hi for x,(lo,hi) in
            zip(w,[(.55,3.3),(-54,54),(-.32,.32)])),'weather outside instrument range')
def nearest(w):
    return min(range(len(SEED['training'])),key=lambda b:
               sum(((x-y)/z)**2 for x,y,z in zip(w,SEED['training'][b],(.55,28,.24))))
def score(x,goal,weights=None):
    low=min(x[:3])/117
    clear=x[3]/1320
    blocked=x[4]/234
    if weights:
        a,b,c,d=weights
        return (a*low+b*clear+c*(1-blocked)+d*blocked)/100
    if goal=='shelter':return .55*low+.25*(sum(x[:3])/351)+.2*clear
    return .35*low+.25*clear+.4*(blocked if goal=='private' else 1-blocked)
def ranking(db,goal):
    if goal in GOALS:return goal,lambda x:score(x,goal)
    row=db.execute('SELECT weights FROM skills WHERE name=?',(goal,)).fetchone()
    if row is None:return None,None
    weights=json.loads(row[0])
    _,_,c,d=weights
    return ('listen' if c>d else 'private' if d>c else 'shelter'),lambda x:score(x,goal,weights)
def index(db):
    archive=json.loads((ROOT/'archive.json').read_text())
    require(len(archive)==len(SEED['training']),'history')
    for b,obs in enumerate(archive):
        require(len(obs)==len(CODES)==256,'catalog')
        robust=sorted(range(256),key=lambda i:(-min(obs[i][:3]),-sum(obs[i][:3]),i))
        shuffled=list(range(256))
        random.Random(39000+b).shuffle(shuffled)
        for g in GOALS:
            bygoal=sorted(range(256),key=lambda i:-score(obs[i],g))
            order=dict.fromkeys(bygoal[:8])
            for triple in zip(robust,shuffled,bygoal):
                for i in triple:order[i]=None
            db.executemany('INSERT INTO pages VALUES(?,?,?,?)',[(g,b,j,CODES[i])for j,i in enumerate(order)])
def search(db,w,goal,limit,measure,bound):
    key,utility=ranking(db,goal)
    if not key:return dict(status='NEED_CAPABILITY',goal=goal,checks=0)
    cell=nearest(w)
    trace=[];hits={};count=0
    while count<limit:
        end=min(limit,max(8,2*count))
        rows=db.execute('SELECT code FROM pages WHERE goal=? AND cell=? AND pos>=? AND pos<? ORDER BY pos',
                        (key,cell,count,end)).fetchall()
        require(len(rows)==end-count,'incomplete directory')
        for (code,) in rows:
            x=measure(code)
            if min(x[:3])>=SEED['minimum']:hits[code]=x
        count=end
        trace.append([count,len(hits)])
        if hits:
            winner=max(hits,key=lambda k:utility(hits[k]))
            return dict(status='RECOMMEND',checks=count,trace=trace,code=winner,rays=hits[winner])
        if count==8:
            upper=bound()
            if min(upper)<SEED['minimum']:
                return dict(status='INFEASIBLE',proof=upper,checks=count,trace=trace)
    return dict(status='INSUFFICIENT_EVIDENCE',checks=count,trace=trace)
