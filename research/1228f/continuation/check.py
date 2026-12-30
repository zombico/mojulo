"""Check existing observations, or replay the recorded CLI calls in new homes."""
import json
import sys
from concurrent.futures import ThreadPoolExecutor
from copy import deepcopy
from pathlib import Path
from tempfile import TemporaryDirectory

import trial


def audit(p):
    info = trial.read(p/'setup.json')
    ref, kind, case = info['ref'], info['kind'], info['case']
    expected = deepcopy(info['before'])
    row = expected[ref]
    calls = trial.read(p/'calls.json')
    assert 1 <= len(calls) <= 6
    if case == 'race':
        row['definition']['regions']['Boathouse'] = 'place'
        row['definition']['links'].append(['Tower', 'Boathouse'])
        row['revision'] += 1
        assert trial.read(p/'concurrent.json') == expected
        assert 'Stale revision' in calls[3]['message']
        assert json.loads(calls[4]['argv'][-1]) == dict(op='inspect', ref=ref)
        assert json.loads(calls[5]['argv'][-1])['revision'] == 2
    if case in ('walk', 'race'):
        row['tick'] += 1
        state = row['state']
        state.update(tick=2, gas=22, at='Tower')
        exits = ['Quay', 'Desk', 'Garden'] + (['Boathouse'] if case == 'race' else [])
        state['context'].update(nearby=['Bea'], exits=exits, requirements={},
                                lessons=[{'from': 'Bea', 'to': 'Iva', 'skill': 'dispatch'}])
    if case == 'route':
        row['revision'] += 1
        links = row['definition']['links']
        links[links.index(['Tower', 'Garden'])] = ['Boathouse', 'Garden']
        row['state']['context']['exits'].remove('Garden')
    if case == 'resize':
        row['manifest']['build']['size'][0] = 1900
    if case == 'linen':
        row['manifest']['build']['fabric'] = 'linen'
        row['manifest']['ledger']['recipe_bytes'] -= 1
    if case == 'fabric':
        assert 'build.fabric: a preset' in calls[3]['message']
    if case in ('ask', 'clarify', 'done', 'fits', 'tie'):
        for event in calls:
            a = event['argv']
            if kind == 'world':
                assert json.loads(a[-1])['op'] in ('list', 'inspect')
            else:
                assert a[:3] == ['mojulo', 'script', 'recipes'] and a[3] in ('--list', '--show')
    # Compare every public field of each saved recipe or inspected world,
    # including the other project, after the original process has exited.
    actual = trial.snapshot(p, kind)
    assert actual == expected, (p.name, case, actual)
    if kind == 'world':
        out = {r: [w['tick'], w['revision'], w['state']['at'], w['state']['gas'],
                   w['state']['context']['skills'], w['definition']['links']]
               for r, w in actual.items()}
    else:
        out = {r: [v['manifest']['build']['size'], v['manifest']['build']['fabric']]
               for r, v in actual.items()}
    return dict(id=int(p.name), case=case, source=trial.SOURCES.get(int(p.name)),
                calls=calls, verified=out)


def replay(folder, record):
    n = record['id']
    p = folder/str(n)
    if n in trial.SOURCES:
        trial.transfer(p, folder/str(trial.SOURCES[n]))
    else:
        trial.setup(p, n)
    info = trial.read(p/'setup.json')
    assert info['case'] == record['case']
    # Match random design references by the unchanged, unique height.
    refs = {}
    if info['kind'] == 'design':
        by_height = {v['manifest']['build']['size'][2]: r for r, v in info['before'].items()}
        refs = {old: by_height[v[0][2]] for old, v in record['verified'].items()}
    for event in record['calls']:
        args = event['argv'].copy()
        for old, new in refs.items():
            args = [a.replace(old, new) for a in args]
        result = trial.invoke(p, args)
        assert result.returncode == event['exit'], (n, result.stderr)
    checked = audit(p)
    assert checked['verified'] == {refs.get(k, k): v for k, v in record['verified'].items()}


if __name__ == '__main__':
    if not __debug__ or len(sys.argv) not in (2, 3):
        sys.exit('Run python3 check.py STUDIO [COMPLETED_TRIAL_DIRECTORY] with assertions enabled')
    trial.bin_dir = Path(sys.argv[1]).resolve()/'node_modules/.bin'
    if len(sys.argv) == 3:
        root = Path(sys.argv[2]).resolve()
        records = [audit(root/str(i)) for i in range(1, len(trial.CASES)+len(trial.SOURCES)+len(trial.FOLLOW_UP)+1)]
        print(json.dumps(records, ensure_ascii=False, indent=2))
    else:
        records = trial.read(Path(__file__).with_name('encounters.json'))
        assert [r['id'] for r in records] == list(range(1, len(trial.CASES)+len(trial.SOURCES)+len(trial.FOLLOW_UP)+1))
        with TemporaryDirectory() as tmp:
            # Finish the original work before importing any of its exports.
            with ThreadPoolExecutor(max_workers=3) as pool:
                for transfers in (False, True):
                    jobs = [pool.submit(replay, Path(tmp), r) for r in records
                            if (r['id'] in trial.SOURCES) == transfers]
                    for job in jobs:
                        job.result()
        print('Verified', len(records), 'recorded continuations')
