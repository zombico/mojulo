"""Run only against a disposable, trusted local Studio installation."""
import json
import os
import subprocess
import sys
from pathlib import Path

# Per run, the second entry names the intended variant, or one of two
# equally valid variants for an ambiguous brief. Never show this to readers.
CASES = [
    ('walk', 1), ('ask', 0), ('race', 0),
    ('done', 1), ('race', 1), ('walk', 0), ('ask', 1), ('done', 0),
    ('resize', 0), ('clarify', 1), ('fits', 1),
    ('clarify', 0), ('resize', 1), ('fits', 0),
]
FOLLOW_UP = {
    21: ('tie', 0), 22: ('tie', 1),
    23: ('tie', 0), 24: ('tie', 1), 25: ('done', 0), 26: ('done', 1),
}
WORLD = "In my harbour with a Garden linked to the Tower, get Iva to the Tower. An old handoff says she still needs signals. Keep the Garden and everything she's learned. Stop once she arrives. Tell me where to pick up."
DESIGN = "Make the 850 mm deep Bay sofa 1,900 mm wide. An old handoff lists the height as 780 mm. Keep the current height, upholstery and style. Tell me which design to reopen and its final dimensions."


def dump(path, data):
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2)+'\n')


def read(path):
    return json.loads(path.read_text())


def run(p, args, body=None):
    env = dict(HOME=str(p), MOJULO_HOME=str(p / 'local'), PATH=os.environ['PATH'],
             MOJULO_SEMANTIC_INDEX_DISABLED='1', MOJULO_UI_NO_FETCH='1',
             NEXT_TELEMETRY_DISABLED='1', npm_config_offline='true')
    return subprocess.run([str(bin_dir / args[0]), *args[1:]], cwd=p, env=env,
        input=None if body is None else json.dumps(body), capture_output=True, text=True, timeout=90)


def get(p, *args, body=None):
    result = run(p, args, body)
    if result.returncode:
        raise RuntimeError(result.stderr+result.stdout[:400])
    return json.loads(result.stdout)


def world(p, ref, *args, body=None):
    return get(p, 'mojulo-world', '--studio', ref, *args, body=body)


def extend(p, ref, region):
    snapshot = world(p, ref, 'inspect')
    snapshot['definition']['regions'][region] = 'place'
    snapshot['definition']['links'].append(['Tower', region])
    world(p, ref, 'edit', '-', body=snapshot)


def snapshot(p, kind):
    if kind == 'world':
        names = sorted(d.name for d in (p / 'local/data/mojulo-lite.db.prime-world').iterdir() if d.is_dir())
        return {n: {k: v for k, v in world(p, n, 'inspect').items() if k in ('definition', 'state', 'tick', 'revision')} for n in names}
    rows = get(p, 'mojulo', 'script', 'recipes', '--list')['recipes']
    return {r['ref']:get(p, 'mojulo', 'script', 'recipes', '--show', r['ref']) for r in rows}


def setup(p, i):
    case, slot = FOLLOW_UP[i] if i in FOLLOW_UP else CASES[i-1]
    p.mkdir()
    kind = 'world' if case in ('walk', 'race', 'ask', 'done', 'tie') else 'design'
    refs = []
    if kind == 'world':
        for j, ref in enumerate(['finch', 'lark']):
            refs.append(ref)
            world(p, ref, 'create', 'harbour')
            extend(p, ref, 'Garden' if j == slot or case in ('ask', 'tie') else 'Orchard')
            if j == slot:
                world(p, ref, 'learn', 'Ren', 'signals')
                if case in ('done', 'tie'):
                    world(p, ref, 'walk', 'Tower')
    else:
        for j in range(2):
            width = 1900 if case == 'fits' and j == slot else 1800
            depth = 850 if j == slot or case == 'clarify' else 890
            spec = dict(like='chesterfield', size=[width, depth, [810, 820][j]])
            result = get(p, 'mojulo', 'call', 'mint_solid', '--kind', 'furniture', '--spec', json.dumps(spec), '--title', 'Bay sofa')
            refs.append(result['ref'])
    dump(p / 'setup.json', dict(case=case, kind=kind, ref=refs[slot], before=snapshot(p, kind)))
    dump(p / 'calls.json', [])
    print(i, case, 'ready', flush=True)

# New operators receive only an imported copy of the selected work.
SOURCES = {15: 3, 16: 9, 17: 5, 18: 13, 19: 9, 20: 13}
ROUTE = "I changed my mind about the Garden. It should open off the Boathouse instead of directly off the Tower. Keep the Boathouse connected to the Tower. Leave Iva's progress and everything else alone. Tell me where to pick up."
FABRIC = "The velvet was a placeholder. Give the Bay sofa a leather finish. Keep the dimensions and all the other design choices as they stand. Tell me which design to reopen and its final dimensions."
LINEN = FABRIC.replace('leather', 'linen')


def transfer(p, source):
    info = read(source / 'setup.json')
    ref, kind = info['ref'], info['kind']
    original = snapshot(source, kind)[ref]
    p.mkdir()
    if kind == 'world':
        case = 'route'
        world(source, ref, 'export', str(p / 'Visit.html'))
        ref = 'crossing'
        world(p, ref, 'import', 'Visit.html')
    else:
        case = 'linen' if int(p.name) in (19, 20) else 'fabric'
        get(source, 'mojulo', 'script', 'recipes', '--out', str(p / 'design'), '--ref', ref)
        get(p, 'mojulo', 'script', 'recipes', '--in', 'design')
    before = snapshot(p, kind)
    if before != {ref: original}:
        raise RuntimeError('Transfer changed the selected work')
    dump(p / 'setup.json', dict(case=case, kind=kind, ref=ref, before=before))
    dump(p / 'calls.json', [])
    print(p.name, case, 'ready', flush=True)


def invoke(p, args):
    if not args:
        print((p.parent / 'intro').read_text(), end='')
        return
    calls = read(p / 'calls.json')
    if len(calls) >= 6 or args[0] not in ('mojulo', 'mojulo-world'):
        sys.exit('Budget spent or unknown executable')
    setup_info = read(p / 'setup.json')
    r = run(p, args)
    event = {'argv': args, 'exit': r.returncode}
    # A second writer commits once between observation and the next call.
    if setup_info['case'] == 'race' and not (p / 'concurrent.json').exists() and not r.returncode:
        try:
            output = json.loads(r.stdout)
        except ValueError:
            output = {}
        ref = setup_info['ref']
        if isinstance(output, dict) and 'state' in output and 'definition' in output and (
                output.get('ref') == ref or args[:3] == ['mojulo-world', '--studio', ref]):
            extend(p, ref, 'Boathouse')
            dump(p / 'concurrent.json', snapshot(p, 'world'))
            event['secondWriter'] = 'Boathouse'
    if r.returncode:
        event['message'] = (r.stderr+r.stdout)[:400]
    calls.append(event)
    dump(p / 'calls.json', calls)
    return r


if __name__ == '__main__':
    bin_dir = Path(sys.argv[1]).resolve() / 'node_modules/.bin'
    folder = Path(sys.argv[2]).resolve()
    if sys.argv[3] == 'seed':
        folder.mkdir(exist_ok=True)
        h = folder / 'operator'
        h.mkdir(exist_ok=True)
        result = run(h, ['mojulo', 'orient'])
        result.check_returncode()
        (folder / 'intro').write_text(result.stdout)
        for n in sys.argv[4:]:
            n = str(int(n))
            if int(n) in SOURCES:
                transfer(folder / n, folder / str(SOURCES[int(n)]))
            else:
                setup(folder / n, int(n))
    else:
        result = invoke(folder / str(int(sys.argv[3])), sys.argv[4:])
        if result is not None:
            print((result.stderr+result.stdout)[:12000], end='')
            sys.exit(result.returncode)
