"""Two commissions over the frozen First Light boards. Python 3.12."""
import csv
import itertools as it
import json
import sys
from collections import Counter
from contextlib import closing
from pathlib import Path

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here.parent / 'world-alpha5'))
import performance as p

slots = [(s, t) for t in range(18, 23) for s in p.bridge]
names = [s + str(t) for s, t in slots]
A = p.compile_rules(p.direction['rules'])
masks = ['AA', 'BB', 'AB', 'BA']
labels = ['whole', 'fixed split', 'adaptive split', 'redirection', 'incompatible']


def boards(db):
    ctx = json.loads(db.execute('select context from base').fetchone()[0])
    rows = [json.loads(t) for t, in db.execute('select ticket from leaves order by i')]
    index = {(r['site'], r['time']): i for i, r in enumerate(rows)}
    recorded = [rows[index[k]] for k in slots]
    snapshot = p.snapshot(db)
    assert p.store.compute(ctx, recorded, []) == [snapshot[index[k]] for k in slots]
    yield 'recorded', recorded
    for name, fog, signal in [('clear', False, 'clear'), ('fog', True, 'active')]:
        yield name, [p.ticket(p.ids.index(s), t, 'FTG' if s in 'WR' else 'FGV',
                              fog=fog, tower=signal)[0] for s, t in slots]


def guide(menus):
    # B's standalone direction selects the first available guide slot.
    # Elsewhere prefer shade, amber, then festival light.
    first = next((i for i, m in enumerate(menus) if 'G' in m), None)
    return ''.join('G' if i == first else next((c for c in 'VTF' if c in m), '-')
                   for i, m in enumerate(menus))


def accepts_b(pair, menus):
    return pair.count('G') == int(any('G' in m for m in menus))


def choices(pair, rows, before, after, *, mandatory=False, reverse=False):
    menus = [after[i][0] for i in pair]
    a = ''.join(after[i][2] for i in pair)
    b = guide(menus[::-1])[::-1] if reverse else guide(menus)
    assert accepts_b(b, menus) and all(c in (m or '-') for c, m in zip(b, menus))
    # Hold the other 23 decisions fixed. A is pointwise once the target is
    # known, and B reads just these two slots. Exhaust all legal pairs.
    legal = set()
    for x in it.product(*(m or '-' for m in menus)):
        trial = [v.copy() for v in after]
        for i, c in zip(pair, x):
            trial[i][2] = c
        location_ok = not mandatory or all((u == 'G') == (v == 'G') for u, v in zip(x, b))
        if location_ok and accepts_b(x, menus) and not p.inspect(rows, before, trial):
            legal.add(''.join(x))
    candidates = {mask: ''.join((a if source == 'A' else b)[j]
                               for j, source in enumerate(mask)) for mask in masks}
    good = [m for m in masks if candidates[m] in legal]
    return dict(A=a, B=b, menus=menus, masks=good, legal=sorted(legal))


def classify(cases):
    common = set.intersection(*(set(c['masks']) for c in cases))
    if common & {'AA', 'BB'}:
        return labels[0]
    if common:
        return labels[1]
    if all(c['masks'] for c in cases):
        return labels[2]
    if all(c['legal'] for c in cases):
        return labels[3]
    return labels[4]


def exercise(db, pair, case, expected):
    # Validate both priority orders, both splits and every additional legal
    # repair against the actual incremental writer. Never publish to the seed.
    from sqlite3 import connect
    old = p.snapshot(db)
    keys = [(s, t) for s, t in db.execute('select site,t from leaves order by i')]
    indices = [keys.index(slots[i]) for i in pair]
    for pick in sorted(set(it.product(*zip(case['A'], case['B']))) |
                       {tuple(x) for x in case['legal']}):
        rules = A + [dict(id='overlay'+str(i), sites=s, lo=t, hi=t, field='rank',
                          prefer=c, end=13) for i, c in zip(pair, pick)
                     for s, t in [slots[i]] if c != '-' and c != case['A'][pair.index(i)]]
        with closing(connect(':memory:')) as dest:
            db.backup(dest)
            p.observe(dest, 12, rules)
            out = p.snapshot(dest)
            assert tuple(out[i][2] for i in indices) == pick
            assert all(out[keys.index(k)] == v for k, v in zip(slots, expected) if k not in (slots[pair[0]], slots[pair[1]]))
            assert all(v[:2] == w[:2] and (k in slots or v == w)
                       for k, v, w in zip(keys, old, out, strict=True))
            p.observe(dest, 13, [])
            assert p.snapshot(dest) == old


def main():
    with closing(p.inherited()) as db:
        ctx = json.loads(db.execute('select context from base').fetchone()[0])
        states = {}
        for name, rows in boards(db):
            before, after = [p.store.compute(ctx, rows, rules) for rules in ([], A)]
            assert not p.inspect(rows, before, after)
            states[name] = (rows, before, after)
        results = {}
        for pair in it.combinations(range(25), 2):
            data = {n: choices(pair, *state) for n, state in states.items()}
            label = classify(list(data.values()))
            key = ' '.join(names[i] for i in pair)
            strict = [choices(pair, *state, mandatory=True) for state in states.values()]
            reverse = [choices(pair, *state, reverse=True) for state in states.values()]
            for base, hard, flipped in zip(data.values(), strict, reverse, strict=True):
                assert base['A'] == hard['A'] and base['B'] == hard['B']
                assert set(hard['legal']) <= set(base['legal'])
                assert flipped['legal'] == base['legal']
            results[key] = dict(category=label, mandatory=classify(strict),
                                reversed=classify(reverse), **data)
            exercise(db, pair, data['recorded'], states['recorded'][2])
        assert len(results) == 300
    for field in ('category', 'mandatory', 'reversed'):
        print(field, Counter(d[field] for d in results.values()))
    assert results['W18 H18']['category'] == 'redirection'
    assert results['W18 H18']['mandatory'] == 'incompatible'
    assert results['W18 H19']['category'] == 'incompatible'
    assert results['H18 H19']['category'] == 'fixed split'
    assert results['H18 L20']['category'] == 'adaptive split'
    assert results['W18 L20']['recorded']['legal'] and not results['W18 L20']['clear']['legal']
    with (here/'pairs.csv').open('w', newline='') as f:
        w = csv.writer(f, lineterminator='\n')
        w.writerow(['pair', 'category', 'mandatory', 'reversed'] + [n+' '+field for n in states
                   for field in ('menus', 'A', 'B', 'masks', 'legal')])
        for k, d in results.items():
            w.writerow([k, d['category'], d['mandatory'], d['reversed']] + [v for n in states for c in [d[n]]
                       for v in ('/'.join(m or '-' for m in c['menus']), c['A'], c['B'],
                                 ' '.join(c['masks']), ' '.join(c['legal']))])


if __name__ == '__main__':
    main()
