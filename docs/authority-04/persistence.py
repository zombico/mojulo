"""Study standing permissions over the Authority 03 decision space."""
import csv
import json
import random
import sqlite3
import sys
from collections import Counter
from contextlib import closing
from itertools import combinations
from pathlib import Path
from tempfile import TemporaryDirectory

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here.parent / 'authority-03'))
import intent as a

# Public source, concern, revision, first and last batches, scope, priority.
# A source is the authority issuing direction, not the producer handling it.
grants = [
    ('A', 'guide', 1, 1, 5, 'bridge', 0),
    ('A', 'escort', 1, 3, 4, 'keystone', 1),
    ('B', 'guide', 1, 6, 6, 'bridge', 0),
    ('A', 'guide', 2, 7, 7, 'bridge', 0),
    ('A', 'guide', 3, 9, 10, 'bridge', 0),
]
events = ['opening', 'producer handoff', 'escort begins', 'escort handoff',
          'escort expires', 'guest director', 'revision', 'one-off only',
          'reissue', 'reversed proposal']
modes = ['forget', 'exact', 'scoped', 'bundled', 'ignore revision', 'global']


def active(batch, group):
    applies = [g for g in grants if g[3] <= batch <= g[4] and
               (g[5] == 'bridge' or any(a.old.slots[i][0] == 'L' for i in group))]
    return max(applies, key=lambda g: g[6], default=None)


def oracle(batch, group, silent=False):
    # Separate test fixture. No lookup by the producer except via a question.
    if silent and batch == 2:
        return 2
    if batch in (3, 4) and any(a.old.slots[i][0] == 'L' for i in group):
        return 0
    if batch == 8:
        return sum(group) % 4
    return [None, 1, 1, 1, 1, 1, 2, 3, None, 2, 2][batch]


def identity(mode, grant, group):
    if mode == 'global':
        return 'all'
    if mode == 'forget' or grant is None:
        return None
    if mode == 'ignore revision':
        return json.dumps([grant[0], grant[1], grant[5]])
    return json.dumps([grant, group if mode == 'exact' else None])


def build(states, size, reverse=False):
    cases = {}
    for group in combinations(range(25), size):
        boards = [a.board_options(group, s, reverse) for s in states]
        cases[group] = [a.legal(boards, k) for k in a.profiles]
    return cases


def allowed(profile, axes):
    return axes & ~profile == 0


def decide(plans, candidates, axes, answer):
    action = a.safe([plans[k] for k in candidates])
    if action != 'ask':
        return action, None
    yes = answer(axes)
    remain = [k for k in candidates if allowed(k, axes) == yes]
    action = a.safe([plans[k] for k in remain])
    assert remain and action != 'ask'
    return action, (axes, yes)


def score(action, truth):
    if action == 'conflict':
        return 'false_conflict' if all(truth) else 'conflict'
    if not all(x in legal for x, legal in zip(action, truth, strict=True)):
        return 'invalid'
    return 'execute'


def run(mode, catalog, path, silent=False):
    results, log = [], []
    for batch, event in enumerate(events, 1):
        # Reopen at every batch. Answers alone survive the producer handoff.
        with closing(sqlite3.connect(path)) as db, db:
            db.execute('create table if not exists answers(scope text, axes int, yes int)')
            count = Counter()
            groups = list(catalog[batch == 10])
            random.Random(400+batch).shuffle(groups)
            for n, group in enumerate(groups, 1):
                plans = catalog[batch == 10][group]
                grant = active(batch, group)
                key = identity(mode, grant, group)
                facts = list(db.execute('select axes,yes from answers where scope=?', (key,)))
                candidates = [k for k in a.profiles if all(allowed(k, x) == y for x, y in facts)]
                axes = a.delta(*group)
                fields = []
                def ask(x):
                    hidden = oracle(batch, group, silent)
                    if mode == 'bundled' and key is not None:
                        fields.extend((bit, allowed(hidden, bit)) for bit in (1, 2))
                        return all(y for bit, y in fields if x & bit)
                    fields.append((x, allowed(hidden, x)))
                    return fields[0][1]
                action, reply = decide(plans, candidates, axes, ask)
                if reply:
                    count['asks'] += 1
                    count['answers'] += len(fields)
                    if key is not None:
                        db.executemany('insert into answers values (?,?,?)',
                                       [(key, x, y) for x, y in fields])
                    if mode == 'scoped' and not silent:
                        log.append([batch, n, ' '.join(a.old.names[i] for i in group),
                                    key or 'one-off', *reply])
                truth = plans[oracle(batch, group, silent)]
                result = score(action, truth)
                if mode in ('forget', 'exact', 'scoped', 'bundled') and not silent:
                    a.verify(action, truth)
                count[result] += 1
            assert sum(count[k] for k in ('conflict','execute','invalid','false_conflict')) == 300
            results.append([mode, batch, event, *[count[k] for k in
                            ('asks', 'execute', 'conflict', 'invalid', 'false_conflict', 'answers')]])
    return results, log


def transfer(pairs, triples):
    # Separate cold-start test. Train on pairs only, then freeze the evidence.
    rows = []
    for hidden in a.profiles:
        for order in range(100):
            groups = list(pairs)
            random.Random(order).shuffle(groups)
            candidates = list(a.profiles)
            questions = 0
            for group in groups:
                action, reply = decide(pairs[group], candidates, a.delta(*group),
                                       lambda x: allowed(hidden, x))
                a.verify(action, pairs[group][hidden])
                if reply:
                    x, y = reply
                    candidates = [k for k in candidates if allowed(k, x) == y]
                    questions += 1
            assert candidates == [hidden]
            rows.append([hidden, order, questions])
        for plans in triples.values():
            a.verify(a.safe([plans[k] for k in candidates]), plans[hidden])
    return rows


def write(name, columns, rows):
    with (here/name).open('w', newline='') as f:
        writer = csv.writer(f, lineterminator='\n')
        writer.writerow(columns.split())
        writer.writerows(rows)


def main():
    p = a.p
    with closing(p.inherited()) as db:
        ctx = json.loads(db.execute('select context from base').fetchone()[0])
        states = []
        for _, rows in a.old.boards(db):
            before, after = [p.store.compute(ctx, rows, rules) for rules in ([], a.old.A)]
            assert not p.inspect(rows, before, after)
            states.append((rows, before, after))
    catalog = {rev: build(states, 2, rev) for rev in (False, True)}
    results = []
    with TemporaryDirectory() as tmp:
        for mode in modes:
            rows, log = run(mode, catalog, Path(tmp)/mode)
            results.extend(rows)
            if mode == 'scoped':
                write('questions.csv', 'batch ordinal pair grant axes answer', log)
            print(mode, [sum(col) for col in list(zip(*rows))[3:]])
        silent, _ = run('scoped', catalog, Path(tmp)/'silent', True)
        print('unannounced change', silent[1])
        results.append(['silent change', *silent[1][1:]])
    write('batches.csv', 'mode batch event asks execute conflict invalid false_conflict answers', results)
    for mode, expected in [('forget', 519), ('exact', 342), ('scoped', 61), ('bundled', 54)]:
        data = [r for r in results if r[0] == mode]
        assert len(data) == 10 and sum(r[3] for r in data) == expected
        assert all(r[6] == r[7] == 0 for r in data)
        assert data[7][3] == 49
    assert silent[1][6:8] == [15, 7]
    transfer_rows = transfer(catalog[False], build(states, 3))
    print(Counter((k, n) for k, _, n in transfer_rows))
    write('transfer.csv', 'profile seed questions', transfer_rows)


if __name__ == '__main__':
    main()
