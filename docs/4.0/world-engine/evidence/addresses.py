"""Build and query Bellwater's experience directory without using held-out answers."""
from resident import connect,create,attach,event,tx,row,WORLD
from stand import wire,load,host,ISA,require
import json,random
from pathlib import Path
read=lambda k:json.loads(Path(k+'.json').read_text())
plan=read('plan')
codes,train,test=[plan[x] for x in ('codes','train','test')]
goals=('shelter','listen','private')
methods=('random','global','nearest','spread','sentinel')
def utility(x,g):
    left,mid,right,v,q=x
    r=(left+mid+right)/351
    low=min(x[:3])/117
    clear=v/1320
    speech=q/234
    if g=='shelter':return 0.55*low+.25*r+.20*clear
    return .35*low+.25*clear+.4*(speech if g=='private' else 1-speech)
def danger(x):return sum(x[:3])*100>=351*90 and min(x[:3])*100<117*80
def distance(w,u):
    return sum(((a-b)/h)**2 for a,b,h in zip(w,u,(.55,28,.24)))
def setup(db):
    create(db,0)
    db.execute('DROP TABLE history')
    db.execute('CREATE TABLE episodes(id INTEGER PRIMARY KEY,payload TEXT)')
    db.execute('CREATE TABLE directory(goal TEXT,cell INTEGER,slot INTEGER,id INTEGER,PRIMARY KEY(goal,cell,slot)) WITHOUT ROWID')
    archive=read('archive')
    def write(g,b,ids):
        db.executemany('INSERT INTO directory VALUES(?,?,?,?)',[(g,b,i,n)for i,n in enumerate(ids[:8])])
    with tx(db):
        for b,obs in enumerate(archive):
            for i,x in enumerate(obs):
                db.execute('INSERT INTO episodes VALUES(?,?)',(b*256+i,wire([b,codes[i],x])))
            for g in goals:
                write(g,b,[b*256+i for i in sorted(range(256),key=lambda i:-utility(obs[i],g))])
            # Store adverse exemplars, including near misses, per incident bearing.
            for side in range(3):
                order=sorted(range(256),key=lambda i:(-int(danger(obs[i]) and obs[i][side]==min(obs[i][:3])),obs[i][side]-sum(obs[i][:3])/3,-sum(obs[i][:3])))
                write('edge'+str(side),b,[b*256+i for i in order])
        for g in goals:
            order=sorted(range(256),key=lambda i:-sum(utility(w[i],g)for w in archive))
            write(g,-1,[i+256*min(range(len(train)),key=lambda b:distance(train[b],[1.4,0,0])) for i in order])
def fetch(db,w,g,m,j):
    cells=sorted(range(len(train)),key=lambda b:distance(w,train[b]))
    ids=[];seen=set();probes=0
    def take(b,goal,slot):
        nonlocal probes
        probes+=1
        n=db.execute('SELECT id FROM directory WHERE goal=? AND cell=? AND slot=?',(goal,b,slot)).fetchone()[0]
        if n%256 not in seen:ids.append(n);seen.add(n%256)
    if m=='random':
        rng=random.Random(38000+j)
        ids=[rng.randrange(48)*256+i for i in rng.sample(range(256),8)]
    elif m in ('nearest','global'):
        for slot in range(8):take(-1 if m=='global' else cells[0],g,slot)
    else:
        for slot in range(8):
            for b in cells[:4]:
                take(b,g,slot)
                if len(ids)==(6 if m=='sentinel' else 8):break
            else:continue
            break
        if m=='sentinel':
            for side in ([2,0,1] if w[1]>=0 else [0,2,1]):
                for slot in range(8):
                    before=len(ids);take(cells[0],'edge'+str(side),slot)
                    if len(ids)>before:break
                if len(ids)==8:break
    assert len(ids)==len(set(i%256 for i in ids))==8
    data=[db.execute('SELECT payload FROM episodes WHERE id=?',(n,)).fetchone()[0]for n in ids]
    history=[json.loads(t) for t in data]
    # The blind first choice uses only remembered consequences, never the live score.
    return dict(ids=ids,probes=probes,bytes=sum(map(len,data)),first=max(range(8),key=lambda i:utility(history[i][2],g)),warnings=[i for i,z in enumerate(history)if danger(z[2])])
if __name__=='__main__':
    db=connect(':memory:');setup(db)
    predictions=[[[fetch(db,w,g,m,j) for m in methods]for g in goals]for j,w in enumerate(test)]
    Path('predictions.json').write_text(wire(predictions))
    print('directory',db.execute('select count(*) from directory').fetchone()[0])
