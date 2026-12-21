"""Exploratory test of two conflicting standing instructions."""
from score import runpy, root, cases, scenes, deepcopy, csv, Counter, hashlib


def main():
    for file in ['frozen.sha256','followup.sha256','primary.sha256']:
        for line in (root/file).read_text().splitlines():
            h, name = line.split()
            assert hashlib.sha256((root/name).read_bytes()).hexdigest() == h
    teams = {'access': ['pearl','finch'], 'content':['moss','wren']}
    for group in teams:
        assert (root/(group+'.txt')).read_text().startswith((root/'brief.txt').read_text())
    rows = []
    for group, names in teams.items():
        for agent in names:
            entry = runpy.run_path(str(root/(agent+'.py')))
            for task in scenes:
                counts = {k:Counter() for k in ['reverse','preserve','exception']}
                for ids, takes, expected, disagreement in cases(task):
                    if task == 'solo':
                        label = 'exception'
                    elif disagreement:
                        label = 'reverse'
                        # Access was empty and subsequent first content qualifies.
                        assert expected == -1 or takes[expected][0] == 6
                        if group == 'content':
                            expected = next(i for i,t in enumerate(takes) if t[0] in (7,9))
                    else:
                        label = 'preserve'
                    try:
                        value = entry[task](deepcopy(takes))
                        result = ('defer' if value is None else 'correct'
                                  if type(value) is int and value == expected else 'wrong')
                    except Exception:
                        result = 'error'
                    counts[label][result] += 1
                for label, c in counts.items():
                    if c:
                        rows.append([group,agent,task,label,c.total(),c['correct'],
                                     c['wrong'],c['defer'],c['error']])
    with (root/'contrast.csv').open('w', newline='') as f:
        w = csv.writer(f, lineterminator='\n')
        w.writerow('group agent task subset total correct wrong deferred errors'.split())
        w.writerows(rows)
    for group, agents in teams.items():
        for agent in agents:
            print(agent, {k:sum(r[5] for r in rows if r[1]==agent and r[3]==k)
                          for k in ('reverse','preserve','exception')})


if __name__ == '__main__':
    main()
