"""Linux cold-process comparison. Supply an installed CLI from this branch."""
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import time

here = Path(__file__).resolve().parent
if sys.platform != 'linux':
    sys.exit('This probe reads Linux peak RSS from wait4.')
cli = Path(sys.argv[1]).resolve(strict=True)


def run(args, jobs):
    with tempfile.TemporaryDirectory() as name:
        root = Path(name)
        env = dict(os.environ, HOME=name, MOJULO_HOME=name, MOJULO_KEPT='off',
                   MOJULO_SEMANTIC_INDEX_DISABLED='1', MOJULO_UI_NO_FETCH='1')
        (root / 'in').write_text(''.join(json.dumps(j)+'\n' for j in jobs))
        with (root / 'in').open() as src, (root / 'out').open('w') as out:
            start = time.monotonic()
            proc = subprocess.Popen(['node', cli, *args], cwd=root, env=env, stdin=src, stdout=out)
            _, status, usage = os.wait4(proc.pid, 0)
            proc.returncode = os.waitstatus_to_exitcode(status)
            elapsed = round(1000 * (time.monotonic() - start))
            if proc.returncode not in (0, 2):
                raise SystemExit(f'{args} failed ({proc.returncode})')
        return (root / 'out').read_text(), dict(ms=elapsed, peakMiB=round(usage.ru_maxrss / 1024), code=proc.returncode)


def local(jobs, cap=None):
    args = ['machine', 'run'] + ([] if cap is None else ['--memory-mib', str(cap)])
    output, cost = run(args, jobs)
    records = [json.loads(line) for line in output.splitlines()]
    assert len(records) == len(jobs)
    assert all(row['status'] in ('ok', 'deferred') for row in records), records
    assert cost['code'] == (2 if any(row['status']=='deferred' for row in records) else 0)
    return records, cost


def read(path):
    return json.loads((here / path).read_text())


watch = read('../03/watch.json')
jobs = [dict(model=watch['model']), dict(inherit=watch), None, read('../12/mill.json')]
jobs += [v['args'] for v in read('../15/visit.json')]
assert len(jobs) == 10
answers, individual = [], []
for index, job in enumerate(jobs):
    if index == 2:
        job = jobs[index] = dict(resume=answers[1]['resume'])
    raw, standard = run(['call', 'run_experiment_sweep', '--json', '-'], [job])
    assert standard['code'] == 0
    answers.append(json.loads(raw))
    records, cold = local([job])
    assert records[0]['result'] == answers[-1]
    row = dict(request=next(iter(job)), studio=standard, machine=cold)
    individual.append(row)
    print(index+1, row, flush=True)

report = dict(individual=individual, batches=[])
for cap in [None, 160, 96, 32]:
    records, cost = local(jobs, cap)
    for record, expected in zip(records, answers):
        if record['status'] == 'ok':
            assert record['result'] == expected
        else:
            assert 'result' not in record and not record['decision']['fits']
    if cap is None:
        assert all(r['status']=='ok' for r in records)
    decisions = [dict(status=r['status'], **r['decision']) for r in records]
    report['batches'].append(dict(cap=cap, cost=cost, decisions=decisions))
    print(cap, cost, [d['status'] for d in decisions], flush=True)
if '--write' in sys.argv:
    (here / 'results.json').write_text(json.dumps(report, indent=2)+'\n')
