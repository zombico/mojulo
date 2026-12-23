"""Run with python3 -B. No database files or checkout writes."""
from pathlib import Path
import json, sqlite3, sys
from contextlib import closing
sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parents[1]/'source/docs/world-alpha4m'))
import store
from events import event
from oracle import reference

def rows(db,sql):
    return [json.loads(x) for x, in db.execute(sql)]

for scope in ('WHL','WHLC','WHLR','WHLCR'):
    with closing(sqlite3.connect(':memory:')) as db:
        store.init(db)
        tickets=rows(db,'select ticket from leaves order by i')
        ctx=rows(db,'select context from base')[0]
        print(scope)
        for r in range(1,9):
            p=event(r)
            if r==3:
                p=dict(p,sites=scope,why='Test the coverage of the proposed welcome')
            rec=store.advance(db,r-1,[p] if p else [])
            if r<3: continue
            actual=rows(db,'select current from leaves order by i')
            active=rows(db,f'select body from policies where end>={r} order by start,rowid')
            assert len(actual)==400 and actual==store.compute(ctx,tickets,active)
            prescribed,truth=reference(r)
            delta=[(t['site'],t['time']) for t,x,y in zip(tickets,actual,prescribed,strict=True) if x!=y]
            assert all(s in set("CR")-set(scope) for s,_ in delta)
            if r==3:
                assert {s for s,h in delta if h==19}==set("CR")-set(scope)
            if r==8: assert not delta
            wrong=sum(x[2]!='?' and x[2]!=y[2] for x,y in zip(actual,truth))
            open_count=sum(x[2]=='?' for x in actual)
            print(r, 'deviations',len(delta),'step19', ''.join(sorted(s for s,h in delta if h==19)) or '-', 'wrong',wrong,'open',open_count)
