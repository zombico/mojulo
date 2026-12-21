"""Observe 4M without changing its provider version, memo keys or publication logic."""
import json,sys,sqlite3,tempfile,subprocess
from pathlib import Path
from collections import Counter
root=Path(__file__).resolve().parent
m=root.parent/'world-alpha4m'
sys.path.insert(0,str(m))
import store
from events import event,names

def observe(db,base,add):
    """Collect per-transaction aggregates on a dedicated replay connection."""
    steps=[]
    def emit(op,qty=1,**extra):
        if steps and steps[-1]['op']==op and not extra:
            steps[-1]['count']+=qty
        else:steps.append(dict(op=op,count=qty,**extra))
    # Whitelist operations only. Do not retain SQL text or expanded bindings.
    def sql(statement):
        s=statement.lower()
        if s.startswith('select * from base'):emit('head')
        elif s.startswith('select body from policies where end='):emit('expiry')
        elif s.startswith('select i from posting'):emit('index')
        elif s.startswith('insert into policies'):emit('install')
        elif s.startswith('select body from policies where end>='):emit('active')
        elif s.startswith('select value from memo'):emit('probe')
        elif s.startswith('insert into memo'):emit('save')
        elif s.startswith('update leaves set current'):emit('write')
    def profile(frame,kind,result):
        if kind!='call':return
        code=frame.f_code
        if code is store.check.__code__:emit('validate')
        elif code is store.compute.__code__:
            rows=frame.f_locals['rows']
            if rows:emit('compute',len(rows))
        elif code is store.reviser.predict.__code__:emit('rank',len(frame.f_locals['tickets']))
    previous=sys.getprofile()
    db.set_trace_callback(sql)
    sys.setprofile(profile)
    try:
        receipt=store.advance(db,base,add)
    except sqlite3.IntegrityError as error:
        if db.in_transaction or str(error)!='injected failure':raise
        emit('rollback')
        receipt=None
    else:
        if db.in_transaction:raise RuntimeError('publication still pending')
        emit('commit')
    finally:
        sys.setprofile(previous)
        db.set_trace_callback(None)
    return steps,receipt

def snapshot(db):
    return [json.loads(x) for x, in db.execute('select current from leaves order by i')]

def step(path,rev,case):
    db=sqlite3.connect(path)
    try:
        if not rev:
            store.init(db)
            return {}
        p=event(rev)
        if case=='narrow':
            # Keep both asked sites and the seed, omit their unasked counterparts.
            p=dict(p,sites='WHL',why='Counterfactual limited to observed sites')
        if case=='abort':
            db.execute("create temp trigger abort_test before insert on journal begin select raise(abort,'injected failure'); end")
        before=snapshot(db)
        images=list(db.iterdump()) if case=='abort' else None
        steps,receipt=observe(db,rev-1,[p] if p else [])
        committed=receipt is not None
        assert committed==(case!='abort')
        if not committed:assert images==list(db.iterdump())
        head=db.execute('select rev from base').fetchone()[0]
        assert head==rev-int(not committed)
        actual=snapshot(db)
        if committed:
            assert json.loads(db.execute('select receipt from journal where rev=?',(head,)).fetchone()[0])==receipt
        rules=[json.loads(s) for s, in db.execute('select body from policies where end>=? order by start,rowid',(head,))]
        ctx=json.loads(db.execute('select context from base').fetchone()[0])
        ts=[json.loads(s) for s, in db.execute('select ticket from leaves order by i')]
        # Outside the traced transaction. Independently evaluate all rows with the actual submitted rules.
        full=store.compute(ctx,ts,rules)
        from oracle import reference
        prescribed,truth=reference(head)
        def loc(i):return ts[i]['site']+str(ts[i]['time'])
        def diffs(expected):
            return [loc(i) for i,(x,y) in enumerate(zip(actual,expected,strict=True)) if x!=y]
        parity=diffs(full); deviation=diffs(prescribed)
        wrong=[loc(i) for i,(x,y) in enumerate(zip(actual,truth,strict=True)) if x[2]!='?' and x[2]!=y[2]]
        menu=sum(x[:2]!=y[:2] for x,y in zip(actual,truth))
        unresolved=sum(x[2]=='?' for x in actual)
        steps.append(dict(op='replay',count=len(actual)))
        steps.append(dict(op='creator',count=len(truth)))
        counts=Counter()
        for e in steps:counts[e['op']]+=e['count']
        changed=[[loc(i),a,b] for i,(a,b) in enumerate(zip(before,actual)) if a!=b]
        if committed:
            hits=len(receipt['hits']);miss=len(receipt['misses'])
            assert counts['probe']==hits+miss and counts['compute']==counts['rank']==counts['save']==miss
            assert counts['write']==len(receipt['changes'])==len(changed)
            assert not parity
        else:hits=None
        if case=='normal':assert not deviation and not wrong and not menu
        if case=='narrow':
            assert set(p['sites'])==set('WHL')
            # Re-execute seed and creator boards with the submitted rule, independent of the evening weather.
            from desk import ticket,ids
            boards=[ticket(ids.index(s),19,opts)[0] for s,opts in [('H','FGV'),('W','FTG'),('L','FGV')]]
            assert [v[2] for v in store.compute(ctx,boards,rules)]==['F']*3
            assert wrong and not parity
        return dict(revision=rev,head=head,case=case,title={'abort':'Interrupted welcome','narrow':'Incomplete welcome'}.get(case,names[rev]),
            active=[a['id'] for a in rules],issued=p,expired=receipt['expired'] if committed else [],
            hits=hits,lookups=counts['probe'],evaluated=counts['rank'],writes=counts['write'],
            changed=changed,parity=parity,deviation=deviation,wrong=wrong,menuErrors=menu,unresolved=unresolved,
            events=steps)
    finally:db.close()

def record():
    with tempfile.TemporaryDirectory() as td:
        def launch(db,n,case='normal'):
            cmd=[sys.executable,str(Path(__file__).resolve()),'--step',str(db),str(n),case]
            return json.loads(subprocess.check_output(cmd))
        runs=[]
        path=Path(td)/'ledger.db'
        launch(path,0)
        for n in range(1,13):
            if n==3:
                import shutil
                for case in ('narrow','abort'):
                    copy=Path(td)/(case+'.db')
                    shutil.copyfile(path,copy)
                    runs.append(launch(copy,n,case))
            runs.append(launch(path,n))
        runs.sort(key=lambda r:(r['case']!='normal',r['revision']))
        return runs
if __name__=='__main__':
    if len(sys.argv)>1 and sys.argv[1]=='--step':
        print(json.dumps(step(sys.argv[2],int(sys.argv[3]),sys.argv[4])))
    else:
        runs=record()
        Path('execution.json').write_text(json.dumps(runs,separators=(',',':'))+'\n')
        for r in runs:print(r['title'],r['hits'],r['evaluated'],r['writes'],len(r['changed']),len(r['wrong']))
