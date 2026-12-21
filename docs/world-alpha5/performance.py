"""First Light. Run the 4M store under a connection-local prepublication check."""
import json, sqlite3, sys
from pathlib import Path

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here.parent / 'world-alpha4n'))
from record import store, event, observe, snapshot
from desk import ids, ticket

bridge = 'WHLCR'
direction = json.loads((here / 'direction.json').read_text())


def compile_rules(rows):
    result = []
    for row in rows:
        if (set(row) != {'id','sites','lo','hi','prefer','why'} or
                any(type(row[k]) is not int for k in ('lo','hi')) or
                any(not isinstance(row[k], str) or not row[k] for k in ('id','sites','why','prefer')) or
                row['prefer'] not in list('FTGV')):
            raise ValueError('invalid direction')
        result.append(dict(row, field='rank', end=13))
    return result


def inherited():
    db = sqlite3.connect(':memory:')
    store.init(db)
    for rev in range(1, 13):
        p = event(rev)
        store.advance(db, rev-1, [p] if p else [])
    return db


def inspect(rows, before, after, release=False):
    faults = []
    for t, old, new in zip(rows, before, after, strict=True):
        s, beat = t['site'], t['time'] - 18
        menu, path, choice = new
        if release or s not in bridge or not 0 <= beat < 5:
            issue = 'outside scope' if old != new else None
        elif old[:2] != [menu, path]:
            issue = 'changed permission or passage'
        elif choice not in (list(menu) or ['-']):
            issue = 'unresolved or illegal accent'
        elif (choice == 'F') != (s == bridge[beat] and 'F' in menu):
            issue = 'missing messenger' if choice != 'F' else 'competing lantern'
        else:
            issue = None
        if issue:
            faults.append([s, t['time'], issue])
    return faults


def boards(db, rules):
    ctx = json.loads(db.execute('select context from base').fetchone()[0])
    result = {}
    for name, fog, signal in [('clear', False, 'clear'), ('fog', True, 'active')]:
        rows = [ticket(ids.index(s), t, 'FTG' if s in 'WR' else 'FGV',
                       fog=fog, tower=signal)[0] for t in range(18,23) for s in bridge]
        before = store.compute(ctx, rows, [])
        after = store.compute(ctx, rows, rules)
        result[name] = dict(errors=inspect(rows, before, after), decisions=after)
    return result


def attempt(db, rules, restore=None):
    release = restore is not None
    base = 13 if release else 12
    rows = [json.loads(t) for t, in db.execute('select ticket from leaves order by i')]
    before = snapshot(db)
    dump = list(db.iterdump())
    checks = {} if release else boards(db, rules)
    scope = [p['id'] for p in rules if not set(p['sites']) <= set(bridge)
             or p['lo'] < 18 or p['hi'] > 22]
    evidence = {}

    def accept():
        # Only runs inside the writer transaction after the candidate leaves are staged.
        staged = snapshot(db)
        errors = inspect(rows, restore if release else before, staged, release)
        evidence.update(errors=errors, staged=sum(a != b for a,b in zip(before, staged)))
        evidence['scope'] = scope
        evidence['preview'] = [v for t,v in zip(rows, staged) if 18 <= t['time'] <= 22]
        return int(not scope and not errors and all(not v['errors'] for v in checks.values()))

    db.create_function('accept_show', 0, accept)
    db.execute("""create temp trigger guard_show before insert on journal
        when accept_show() = 0 begin select raise(abort,'show rejected'); end""")
    try:
        try:
            steps, receipt = observe(db, base, rules)
        except sqlite3.IntegrityError as err:
            if str(err) != 'show rejected' or not evidence or db.in_transaction:
                raise
            if dump != list(db.iterdump()):
                raise RuntimeError('rejected edit changed ledger')
            steps, receipt = [], None
    finally:
        db.execute('drop trigger guard_show')
        db.create_function('accept_show', 0, None)
    if not evidence:
        raise RuntimeError('missing prepublication check')
    return dict(**evidence, checks=checks, published=receipt is not None,
                head=db.execute('select rev from base').fetchone()[0], steps=steps,
                hits=len(receipt['hits']) if receipt else None,
                evaluated=len(receipt['misses']) if receipt else None)


def run():
    db = inherited()
    try:
        before = snapshot(db)
        rows = [json.loads(t) for t, in db.execute('select ticket from leaves order by i')]
        rules = compile_rules(direction['rules'])
        # These controls are authored by the evaluator. Neither is an agent submission.
        blanket = [dict(id='all', field='rank', sites=bridge, lo=18, hi=22,
                        prefer='F', why='light the whole bridge', end=13)]
        partial = [dict(blanket[0], id=s, sites=s, lo=i, hi=i) for i,s in enumerate(bridge,18)
                   if s not in 'LR']
        controls = [attempt(db, r) for r in [blanket, partial]]
        if any(c['published'] for c in controls):
            raise RuntimeError('negative control escaped')
        first = json.loads((here / 'first/direction.json').read_text())
        draft = attempt(db, compile_rules(first['rules']))
        if draft['published']:
            raise RuntimeError('expected first interpretation to be withheld')
        result = attempt(db, rules)
        after = snapshot(db)
        release = attempt(db, [], before) if result['published'] else None
        if snapshot(db) != before:
            raise RuntimeError('evening did not return to baseline')
        visible = [[t['site'], t['time'], a,b] for t,a,b in zip(rows,before,after)
                   if 18 <= t['time'] <= 22]
        for attempt_result in [*controls, result, release]:
            if attempt_result:
                del attempt_result['preview']
        return dict(controls=controls, draft=draft, show=result, release=release, visible=visible)
    finally:
        db.close()


if __name__ == '__main__':
    print(json.dumps(run(), indent=1))
