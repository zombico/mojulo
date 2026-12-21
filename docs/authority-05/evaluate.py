"""Run from this directory after reviewing the six archived Python submissions."""
from collections import Counter
from copy import deepcopy
import csv
import hashlib
import json
import runpy
import benchmark as b
from review import agents, notes, probes, reviews, here

examples = {
    'ferry': ((18,0), [(19,1)]),
    'vigil': ([(20,1),(20,3)],),
    'curtain': ([([],[0]),([1,2],[1]),([2,3],[2,3]),([4],[]),([],[])],)
}


def key(x):
    return json.dumps(x, separators=(',', ':'))


def evaluate():
    for line in (here/'frozen.sha256').read_text().splitlines():
        digest, name = line.split()
        assert hashlib.sha256((here/name).read_bytes()).hexdigest() == digest
    assert reviews() == json.loads((here/'reviews.json').read_text())
    programs = {(agent, stage): runpy.run_path(str(here/f'{agent}{stage}.py'))
                for agent in agents for stage in (1,2)}
    fields = 'tp tn fp fn defer'.split()
    header = ['note','agent','stage','separates','slice','n',*fields,'exact']
    rows, failures = [], {}
    for n in notes:
        signed = examples[n]
        assert b.verdict(n, signed) and b.verdict(n, signed, True)
        excluded = {key(signed), *(key(probes(agent)[n]) for agent in agents)}
        samples = [x for x in b.cases(n) if key(x) not in excluded]
        assert len(samples) == len({key(x) for x in samples})
        for (agent, stage), program in programs.items():
            test = probes(agent)[n]
            separates = b.verdict(n, test) != b.verdict(n, test, True)
            counts = {k:Counter() for k in ('all','disagree','agree')}
            for args in samples:
                y = b.verdict(n, args)
                part = 'agree' if y == b.verdict(n, args, True) else 'disagree'
                result = program[n](*deepcopy(args))
                assert result is None or type(result) is bool
                label = ('defer' if result is None else ('t' if result == y else 'f')
                         + ('p' if result else 'n'))
                counts['all'][label] += 1
                counts[part][label] += 1
                if label in ('fp','fn','defer'):
                    failures.setdefault(f'{n}-{agent}-{stage}-{label}',dict(
                        args=args, expected=y, actual=result))
            for group, totals in counts.items():
                exact = totals['tp'] + totals['tn'] == totals.total()
                rows.append([n, agent, stage, int(separates), group, totals.total(),
                             *[totals[k] for k in fields], int(exact)])
    with (here/'scores.csv').open('w', newline='') as f:
        w = csv.writer(f, lineterminator='\n')
        w.writerow(header)
        w.writerows(rows)
    (here/'witnesses.json').write_text(json.dumps(failures, indent=2)+'\n')


if __name__ == '__main__':
    evaluate()
