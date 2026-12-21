"""Exploratory only. Pool votes blind to the label, then check the primary reading."""
from collections import Counter
from evaluate import agents, examples, key, notes, probes, runpy, here, b


def vote(answers):
    definite = set(answers) - {None}
    return next(iter(definite)) if len(definite) == 1 else None


if __name__ == '__main__':
    for stage in (1, 2):
        programs = [runpy.run_path(str(here/f'{x}{stage}.py')) for x in agents]
        for n in notes:
            excluded = {key(examples[n]), *(key(probes(agent)[n]) for agent in agents)}
            count = Counter()
            for args in b.cases(n):
                if key(args) in excluded:
                    continue
                answers = [f[n](*args) for f in programs]
                decision = vote(answers)
                count['conflicting'] += len(set(answers)-{None}) > 1
                count['defer'] += decision is None
                count['single'] += answers.count(None) == 2
                count['wrong'] += decision is not None and decision != b.verdict(n, args)
                count['correct'] += decision == b.verdict(n, args)
            print(stage, n, dict(count))
