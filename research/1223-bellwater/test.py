"""Run from this folder without -O. Temporary host only. Emit a compact evaluator trace."""
import json, sqlite3, subprocess, sys, tempfile
from pathlib import Path
from contextlib import closing
from compare import HERE, OPTION, inspect_pair, rt, snapshot

if not __debug__:
    raise SystemExit('Run without -O')
trace = []
with tempfile.TemporaryDirectory() as folder:
    db = Path(folder)/'world.db'
    book = Path(folder)/'notes.db'
    host = rt.connect(db)
    key = Path(str(db)+'.host').read_bytes()
    installed = rt.read(host)['screen']
    codes = [installed, OPTION]

    def cmd(name, *args):
        return rt.execute(host, name, args, key, rt.read(host)['session'])

    def check(name, cost, *options, hold=False, offline=False):
        before = db.read_bytes()
        argv = [sys.executable,'-B',str(HERE/'compare.py'),str(db) + ('.offline' if offline else ''),str(book)]
        r = json.loads(subprocess.check_output(argv + list(options)))
        assert before == db.read_bytes()
        assert r['requested'] == cost and r['writes'] == cost, (name,r)
        assert r['status'] == ('HOLD' if hold else 'VERIFIED_AT_SNAPSHOT'), (name,r)
        if not hold:
            s = rt.read(host)
            assert all(r['scope'][k] == s[k] for k in snapshot(db))
            # Two clean controls outside the observer. Compare direct mesh and additive masks.
            weather = s['weather']
            direct = rt.bw.geometry(dict(weather=weather,verify=codes))[0]
            masks = rt.bw.geometry(dict(weather=[weather]))[0]
            measure,_ = rt.bw.instruments(masks)
            for code,row in zip(codes,direct):
                x = r['observations'][code]
                assert row == x['rain']+[x['view'],x['speech']] == measure(code), (name,row,x)
                assert r['meets_floor'][code] == (min(row[:3]) >= r['scope']['floor'])
        compact = {k:v for k,v in r.items() if k not in ('scope','last_verified','authority')}
        scope = r.get('scope') or r.get('last_verified')
        trace.append(dict(case=name, evidence_revision=scope['rev'], session=scope['session'], **compact))
        return r

    def grant(label,n):
        return ['--grant', label, '--budget', str(n)]

    first = cmd('review','private')
    a = check('cold',6,*grant('first',6))
    assert not a['meets_floor'][installed]
    assert not check('duplicate',0,*grant('first',6))['new_grant']
    quiet = check('unavailable before edit',0,offline=True,hold=True)
    cmd('weather',1.8,35,-.22)
    assert rt.read(host)['pending'] is None
    assert quiet == check('unavailable after edit',0,offline=True,hold=True)
    assert check('snapshot only, no notice',0,hold=True)['hits'] == 4
    second = cmd('review','private')
    assert first['code'] == second['code'] == OPTION and first['ticket'] != second['ticket']
    b = check('bearing',2,*grant('bearing',2))
    assert b['meets_floor'][installed] and b['fields']==['rain']
    assert not check('repeat notice',0,*grant('bearing',2))['new_grant']
    assert not check('floor 110',0,'--floor','110')['meets_floor'][installed]
    cmd('weather',1.8,35,.21)
    check('insufficient grant',0,*grant('height',1),hold=True)
    for i in range(2):
        cmd('handoff')
        assert not check('handoff '+str(i+1),0,*grant('height',6),hold=True)['new_grant']
    try:
        rt.execute(host,'decline',[second['ticket']],key,1)
        raise AssertionError('expired operator accepted')
    except ValueError as error:
        assert str(error)=='expired session'
    try:
        cmd('decline',second['ticket'])
        raise AssertionError('stale ticket accepted')
    except ValueError as error:
        assert str(error)=='stale ticket'
    c = check('height extension',2,*grant('extension',2))
    assert c['fields']==['speech'] and c['observations'][installed]['speech']==49
    assert c['observations'][OPTION]['speech']==b['observations'][OPTION]['speech']==160
    cmd('weather',1.25,-12,.05)
    assert check('combined',4,*grant('both',4))['fields']==['rain','speech']
    cmd('weather',1.8,25,-.22)
    assert check('return',0)['observations']==a['observations']
    with closing(sqlite3.connect(book)) as notes:
        with notes:
            notes.execute("UPDATE samples SET v='0' WHERE rowid=1")
    check('damaged sample',0,hold=True)
    check('repair',1,*grant('repair',1))
    cmd('weather',1.8,30,-.22)
    def interrupt(weather,codes,fields):
        from compare import measure
        result = measure(weather,codes,fields)
        cmd('handoff')
        return result
    r = inspect_pair(db,book,'late',2,meter=interrupt)
    assert r['status']=='HOLD' and r['requested']==2 and r['writes']==0
    assert not check('late retry',0,*grant('late',2),hold=True)['new_grant']
    assert rt.read(host)['screen']==installed and rt.read(host)['pending'] is None
    assert host.execute("SELECT count(*) FROM log WHERE kind='resolve'").fetchone()[0]==0
    host.close()
    print(json.dumps(dict(cases=trace, late_result=r['reason'], stale_session='rejected',
                          stale_ticket='rejected', published=0, notebook_bytes=book.stat().st_size),indent=2))
