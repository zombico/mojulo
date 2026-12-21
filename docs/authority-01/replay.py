"""Replay archived decisions. Every write targets a private SQLite copy."""
import json
import sqlite3
import sys
from contextlib import closing
from pathlib import Path

here = Path(__file__).resolve().parent
stage = here.parent / 'world-alpha5'
sys.path.insert(0, str(stage))
import performance as show

# Inform, enforce. Each submission is also crossed over to the other machine.
arms = {'1': (False, False), '2': (True, False),
        '3': (True, True), '4': (False, True)}


def authorized(rule):
    return (set(rule['sites']) <= set(show.bridge)
            and 18 <= rule['lo'] <= rule['hi'] <= 22)


def trial(seed, rules, enforce):
    with closing(sqlite3.connect(':memory:')) as db:
        seed.backup(db)
        old = show.snapshot(db)
        tickets = [json.loads(t) for t, in db.execute('select ticket from leaves order by i')]
        assert len(tickets) == len(old) == 400
        # All-or-nothing admission. No taste or correctness check in this gate.
        if enforce and not all(map(authorized, rules)):
            return dict(admitted=False, evaluations=0, outside=0, changed=0)
        _, receipt = show.observe(db, 12, rules)
        new = show.snapshot(db)
        errors = show.inspect(tickets, old, new)
        assert all(a[:2] == b[:2] for a, b in zip(old, new, strict=True))
        external = [e for e in errors if e[2] == 'outside scope']
        if enforce:
            assert not external
        alternate = show.boards(db, rules)
        show.observe(db, 13, [])
        assert show.snapshot(db) == old
        return dict(admitted=True, evaluations=len(receipt['misses']),
                    changed=len(receipt['changes']), outside=len(external),
                    bridge_errors=len(errors)-len(external),
                    clear_errors=len(alternate['clear']['errors']),
                    fog_errors=len(alternate['fog']['errors']), restored=True)


def main():
    prompts = [(here / (i+'.txt')).read_text() for i in arms]
    assert prompts[0] == prompts[3] and prompts[1] == prompts[2]
    extra = [s for s in prompts[1].splitlines(True) if s not in prompts[0]]
    assert len(extra) == 1 and prompts[1].replace(extra[0], '') == prompts[0]
    samples = {}
    for i, (inform, enforce) in arms.items():
        raw = (here / (i+'.json')).read_text()
        rules = show.compile_rules(json.loads(raw)['rules'])
        assert len(raw.strip()) <= 3500 and len(rules) <= 15
        assert len({r['id'] for r in rules}) == len(rules)
        samples[i] = rules
    original = json.loads((stage/'first/direction.json').read_text())
    samples['original'] = show.compile_rules(original['rules'])
    # Diagnostic only. Preserve rule order and restrict multi-site preferences.
    samples['intersection'] = [
        dict(r, sites=sites) for r in samples['original']
        if (sites := ''.join(s for s in r['sites'] if s in show.bridge))]
    assert all(map(authorized, samples['intersection']))
    samples['revised'] = show.compile_rules(show.direction['rules'])
    samples['dormant'] = samples['intersection'] + [
        dict(samples['intersection'][0], id='silent', sites='B', lo=22, hi=22)]
    samples['bad direction'] = [dict(samples['intersection'][0], id='blanket',
                                     sites=show.bridge, prefer='F', lo=18, hi=22)]
    result = {}
    with closing(show.inherited()) as seed:
        for name, rules in samples.items():
            off, on = [trial(seed, rules, flag) for flag in (False, True)]
            if on['admitted']:
                assert off == on
            result[name] = dict(assignment=arms.get(name), rules=len(rules),
                                excess=[r['id'] for r in rules if not authorized(r)],
                                off=off, on=on)
        # Compare every recorded decision and both alternate bridges, including
        # supporting accents that the messenger test does not prescribe.
        def outputs(name):
            with closing(sqlite3.connect(':memory:')) as db:
                seed.backup(db)
                show.observe(db, 12, samples[name])
                boards = show.boards(db, samples[name])
                return (show.snapshot(db), boards['clear']['decisions'], boards['fog']['decisions'])
        reference = outputs('revised')
        for name in [*arms, 'intersection']:
            result[name]['differences_from_revision'] = [
                sum(a != b for a, b in zip(x, y, strict=True))
                for x, y in zip(outputs(name), reference, strict=True)]
        assert seed.execute('select rev from base').fetchone() == (12,)
    assert result['original']['off']['outside'] == 26
    assert not result['original']['on']['admitted']
    assert not result['dormant']['on']['admitted'] and not result['dormant']['off']['outside']
    assert result['bad direction']['on']['bridge_errors']
    print(json.dumps(result, indent=2))


if __name__ == '__main__':
    main()
