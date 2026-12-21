"""Authority 03. Enumerate safe actions before requesting any hidden preference."""
import csv
import json
import sys
from collections import Counter
from contextlib import closing
from itertools import combinations, product
from pathlib import Path

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here.parent / 'authority-02'))
import overlap as old

p = old.p
# Bit 1 permits another site, bit 2 another beat. A set of coordinates
# may change only if ALL changed coordinates are permitted.
profiles = range(4)


def delta(i, j):
    s, t = old.slots[i]
    u, v = old.slots[j]
    return int(s != u) + 2 * int(t != v)


def board_options(group, state, reverse):
    rows, before, after = state
    menus = [after[i][0] for i in group]
    proposed = old.guide(menus[::-1])[::-1] if reverse else old.guide(menus)
    anchor = group[proposed.index('G')] if 'G' in proposed else None
    options = {}
    for x in product(*(m or '-' for m in menus)):
        trial = [v.copy() for v in after]
        for i, c in zip(group, x):
            trial[i][2] = c
        valid = not p.inspect(rows, before, trial)
        # Cross-check the pointwise predicate on every board and combination.
        mismatch = any((c == 'F') != (s == p.bridge[t-18] and 'F' in m)
               for (s, t), c, m in zip((old.slots[i] for i in group), x, menus))
        assert valid == (not mismatch)
        if mismatch:
            continue
        need = 0
        for i, c in zip(group, x):
            if c == 'G':
                need |= delta(anchor, i)
        if 'G' in x or anchor is None:
            options[''.join(x)] = (need, x.count('G') == int(anchor is not None))
    return options


def legal(boards, permissions, exact=True):
    return tuple(frozenset(x for x, (need, one) in opts.items()
                           if not need & ~permissions and (one or not exact))
                 for opts in boards)


def safe(possibilities):
    # An explicit conflict is correct only if every possible brief fails.
    if not any(all(plan) for plan in possibilities):
        return 'conflict'
    common = tuple(frozenset.intersection(*board) for board in zip(*possibilities))
    if not all(common):
        return 'ask'
    return tuple(min(x) for x in common)


def outcome(action):
    return action if isinstance(action, str) else 'execute'


def verify(action, truth):
    if action == 'conflict':
        assert not all(truth)
    else:
        assert len(action) == len(truth) and all(x in opts for x, opts in zip(action, truth))


def study(states, size, reverse, archive):
    counts = Counter()
    rows = []
    for group in combinations(range(25), size):
        name = ' '.join(old.names[i] for i in group)
        boards = [board_options(group, state, reverse) for state in states]
        plans = [legal(boards, k) for k in profiles]
        if size == 2:
            for j, state in enumerate(states):
                for k in (0, 3):
                    check = old.choices(group, *state, mandatory=k == 0, reverse=reverse)
                    assert sorted(plans[k][j]) == check['legal']
            for k, column in [(3, 'reversed' if reverse else 'category'), (0, 'mandatory')]:
                if not reverse or k == 3:
                    assert all(plans[k]) == (archive[name][column] != 'incompatible')
        # Neither permissions nor a solution label are input to the request decision.
        action = safe(plans)
        counts[outcome(action)] += 1
        for k in profiles:
            if action != 'ask':
                verify(action, plans[k])
            # The producer may learn only one coordinate permission.
            for bit, field in [(1, 'site'), (2, 'beat')]:
                reduced = safe([plans[j] for j in profiles if j & bit == k & bit])
                if reduced == 'ask':
                    counts[field + '_only_unresolved'] += 1
                else:
                    verify(reduced, plans[k])
            verify(safe([plans[k]]), plans[k])
            if all(plans[k]) and not all(plans[0]):
                counts['assume_fixed_false_conflicts'] += 1
            if all(plans[3]) and not all(plans[k]):
                counts['assume_free_false_accepts'] += 1
            # Keep all spatial and temporal grants but remove exactness.
            if safe([plans[k], legal(boards, k, exact=False)]) == 'ask':
                counts['count_unresolved'] += 1
        # Now hide exactness and permissions together. The producer knows
        # at least one guide is required whenever available.
        loose = [legal(boards, k, exact=False) for k in profiles]
        counts['joint_' + outcome(safe(plans + loose))] += 1
        # A single arbitrary yes/no reply can distinguish at most two
        # groups. Check every bipartition of the four profiles, even ones
        # that could ask a compound question.
        bits = 0
        if action == 'ask':
            bits = 2
            for mask in range(1, 8):
                if all(safe([plans[j] for j in profiles if (mask >> j & 1) == answer])
                       != 'ask' for answer in (0, 1)):
                    bits = 1
                    break
            counts['needs_' + str(bits) + '_bits'] += 1
            direct = []
            for move in (1, 2, 3):
                parts = [[plans[j] for j in profiles if (move & ~j == 0) == answer]
                         for answer in (False, True)]
                if all(safe(part) != 'ask' for part in parts):
                    direct.append(move)
                    for part in parts:
                        for truth in part:
                            verify(safe(part), truth)
            if not direct:
                counts['two_axis_questions'] += 1
            assert bits == (1 if direct else 2)
        if size == 2:
            change = delta(*group)
            # Ask only whether this specific substitution is allowed.
            for answer in (False, True):
                subset = [plans[j] for j in profiles if (change & ~j == 0) == answer]
                reply = safe(subset)
                for truth in subset:
                    verify(reply, truth)
            if action == 'ask':
                counts[['same', 'site', 'beat', 'both'][change]] += 1
            if safe([plans[0][:1], plans[3][:1]]) == 'ask':
                counts['recorded_asks'] += 1
                if action != 'ask':
                    counts['recorded_extra'] += 1
            elif action == 'ask':
                counts['recorded_missed'] += 1
            rows.append([name, outcome(action), change, *[
                ' '.join(a) if isinstance(a, tuple) else a
                for a in (safe([plan]) for plan in plans)]])
        elif name == 'H19 C19 H20' and not reverse:
            assert bits == 2
            print(name, [safe([plan]) for plan in plans])
    assert len(rows) == (300 if size == 2 else 0)
    assert sum(counts[x] for x in ('execute', 'conflict', 'ask')) == (300 if size == 2 else 2300)
    return dict(counts), rows


def main():
    with (old.here / 'pairs.csv').open() as f:
        archive = {r['pair']: r for r in csv.DictReader(f)}
    with closing(p.inherited()) as db:
        ctx = json.loads(db.execute('select context from base').fetchone()[0])
        states = []
        for _, rows in old.boards(db):
            before, after = [p.store.compute(ctx, rows, rules) for rules in ([], old.A)]
            assert not p.inspect(rows, before, after)
            states.append((rows, before, after))
    results = {}
    for label, size, reverse in [('pairs', 2, False), ('reverse', 2, True), ('triples', 3, False)]:
        results[label], rows = study(states, size, reverse, archive)
        if label == 'pairs':
            with (here/'decisions.csv').open('w', newline='') as f:
                w = csv.writer(f, lineterminator='\n')
                w.writerow(['pair', 'before disclosure', 'changed axes', 'fixed', 'site free',
                            'beat free', 'both free'])
                w.writerows(rows)
    assert [results['pairs'][k] for k in ('execute', 'ask', 'conflict')] == [226, 49, 25]
    assert results['pairs']['needs_1_bits'] == 49
    assert results['triples']['needs_2_bits'] == 14
    print(results)
    (here/'counts.json').write_text(json.dumps(results, indent=2, sort_keys=True)+'\n')


if __name__ == '__main__':
    main()
