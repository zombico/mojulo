"""Replay the archived entrants after reviewing their code."""
import csv
import hashlib
import json
import runpy
from collections import Counter
from copy import deepcopy
from pathlib import Path
from benchmark import scenes, cases

root = Path(__file__).resolve().parent
teams = {'brief': ['cedar','dune','iris'], 'guided':['bay','elm','fern']}


def main():
    for line in (root/'frozen.sha256').read_text().splitlines():
        h, name = line.split()
        assert hashlib.sha256((root/name).read_bytes()).hexdigest() == h
    out, witnesses = [], {}
    for team, subjects in teams.items():
        for subject in subjects:
            functions = runpy.run_path(str(root/f'{subject}.py'))
            for note in scenes:
                counts = {k:Counter() for k in ('all','distinguishing','other')}
                for ids, takes, expected, disagrees in cases(note):
                    try:
                        value = functions[note](deepcopy(takes))
                        result = ('defer' if value is None else 'correct'
                                  if type(value) is int and value == expected else 'wrong')
                    except Exception as e:
                        value, result = repr(e), 'error'
                    part = 'distinguishing' if disagrees else 'other'
                    for group in ('all', part):
                        counts[group][result] += 1
                    if result != 'correct':
                        witnesses.setdefault(f'{subject}-{note}-{part}-{result}',
                            dict(ids=ids, takes=takes, expected=expected, actual=value))
                assert counts['all'].total() == 432 and counts['distinguishing'].total() > 0
                for group, c in counts.items():
                    out.append([team, subject, note, group, c.total(), c['correct'],
                                c['wrong'], c['defer'], c['error']])
    with (root/'scores.csv').open('w', newline='') as f:
        w = csv.writer(f, lineterminator='\n')
        w.writerow('team agent note slice total correct wrong deferred errors'.split())
        w.writerows(out)
    (root/'witnesses.json').write_text(json.dumps(witnesses, indent=2)+'\n')
    for team in teams:
        for note in scenes:
            for part in ('all','distinguishing'):
                rows = [r for r in out if r[0]==team and r[2:4]==[note,part]]
                print(team, note, part, [sum(c) for c in list(zip(*rows))[4:]],
                      [r[5] for r in rows])


if __name__ == '__main__':
    main()
