"""Replay the F05 commissions against an installed Studio. Use trusted records only."""
import json
import shutil
import struct
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from tempfile import TemporaryDirectory

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / 'continuation'))
import trial as cli

RECORDS = {r['id']: r for r in cli.read(HERE / 'encounters.json')}
NAMES = ['Bellwater', 'Inlay', 'Bellglass', 'Bookmark', 'Gull-Light', 'Oxblood']


def replay(p, n, refs=None):
    commands = RECORDS[n]['calls']
    assert 0 < len(commands) <= 6
    for command in commands:
        assert command[0] in ('mojulo', 'mojulo-world')
        args = [refs.get(x, x) for x in command] if refs else command
        result = cli.run(p, args)
        if result.returncode:
            raise RuntimeError((n, args[:3], result.stderr[:500]))
        if n == 6 and args[1:3] == ['pack_object', 'mint_solid']:
            refs[RECORDS[n]['refs'][0]] = json.loads(result.stdout)['ref']


def assert_denied(p, reason):
    before = cli.world(p, 'fog', 'inspect')
    r = cli.run(p, ['mojulo-world', '--studio', 'fog', 'walk', 'Tower'])
    assert r.returncode and json.loads(r.stderr)['error'] == 'Requires ' + reason
    assert cli.world(p, 'fog', 'inspect') == before


def adventure(n, a, b, test, out):
    replay(a, n)
    ref, = RECORDS[n]['refs']
    initial = cli.snapshot(a, 'world')
    assert set(initial) == {ref}
    one = initial[ref]
    stop, = set(one['definition']['regions']) - {'Quay', 'Tower', 'Desk'}
    person, = [k for k, v in one['definition']['inhabitants'].items() if v['at'] == stop]
    skill, = one['definition']['inhabitants'][person]['has']
    original, changed = out / 'Clear.html', out / 'Fog.html'
    cli.world(a, ref, 'export', str(original))
    cli.world(b, 'harbour', 'import', str(original))
    assert cli.snapshot(b, 'world') == {'harbour': one}
    replay(b, n+6)
    two = cli.snapshot(b, 'world')['harbour']
    for save in (one, two):
        assert save['tick'] == 1 and save['state']['gas'] == 23
        assert save['state']['at'] == 'Quay' and save['state']['context']['skills'] == ['signals']
    assert two['revision'] == one['revision'] + 1
    for k in set(one['definition']) | set(two['definition']):
        if k != 'laws':
            assert one['definition'][k] == two['definition'][k]
    assert {(r['at'], r['on'], r['requires']) for r in two['definition']['laws']} == {
        (stop, 'enter', 'signals'), ('Tower', 'enter', skill), ('Desk', 'river', 'dispatch')}
    cli.world(b, 'harbour', 'export', str(changed))
    for name, path in [('clear', original), ('detour', original), ('fog', changed)]:
        cli.world(test, name, 'import', str(path))
    assert cli.snapshot(test, 'world') == {'clear': one, 'detour': one, 'fog': two}
    assert cli.world(test, 'clear', 'walk', 'Tower')['at'] == 'Tower'
    assert cli.world(test, 'detour', 'walk', stop)['at'] == stop
    assert cli.world(test, 'detour', 'walk', 'Tower')['at'] == 'Tower'
    assert_denied(test, skill)
    assert cli.world(test, 'fog', 'walk', stop)['at'] == stop
    assert_denied(test, skill)
    cli.world(test, 'fog', 'learn', person, skill)
    assert cli.world(test, 'fog', 'walk', 'Tower')['at'] == 'Tower'
    if skill != 'dispatch':
        cli.world(test, 'fog', 'learn', 'Bea', 'dispatch')
    cli.world(test, 'fog', 'walk', 'Desk')
    assert cli.world(test, 'fog', 'offer', 'W')['tick'] == (6 if skill == 'dispatch' else 7)
    print('PASS', out.name, stop, person, skill, flush=True)


def dimensions(path):
    # These lit exports have a single uniformly scaled root. Read the actual
    # vertex positions before its axis rotation. The separate grid lies below z=0.
    with path.open('rb') as f:
        assert f.read(4) == b'glTF'
        f.seek(12)
        length, tag = struct.unpack('<I4s', f.read(8))
        assert tag == b'JSON'
        doc = json.loads(f.read(length))
        f.read(8)
        buf = f.read()
    root = doc['nodes'][-1]
    scale = root['scale'][0] * 1000
    assert root['name'] == 'mojulo' and len(set(root['scale'])) == 1
    points = []
    for index in root['children']:
        node = doc['nodes'][index]
        if 'mesh' not in node:
            continue
        assert not set(node).intersection(('translation', 'rotation', 'matrix', 'scale'))
        for primitive in doc['meshes'][node['mesh']]['primitives']:
            acc = doc['accessors'][primitive['attributes']['POSITION']]
            view = doc['bufferViews'][acc['bufferView']]
            assert (acc['type'], acc['componentType']) == ('VEC3', 5126)
            start = view.get('byteOffset', 0) + acc.get('byteOffset', 0)
            vertices = [struct.unpack_from('<3f', buf, start+i*view.get('byteStride', 12))
                        for i in range(acc['count'])]
            # The grid can share a mesh with the table. All these tables
            # stand on z=0 and the grid sits more than 28 mm below it.
            assert not any(-28 < v[2]*scale < -0.01 for v in vertices)
            points.extend(v for v in vertices if v[2]*scale >= -0.01)
    return [round((max(axis)-min(axis))*scale, 2) for axis in zip(*points)]


def detail(manifest):
    if 'build' in manifest:
        b = manifest['build']
        return b['legs'], b['tint'], {k: v for k, v in b['dials'].items() if k != 'w'}
    return {(k, part['id'], part.get('tint'), part.get('material'))
            for k in ('lathes', 'extrudes', 'sweeps') for part in manifest.get(k, [])}


def tables(n, a, b, test, out):
    replay(a, n, {})
    initial = cli.snapshot(a, 'design')
    ref, = initial
    cli.get(a, 'mojulo', 'script', 'recipes', '--out', str(out/'Original'), '--ref', ref)
    cli.get(b, 'mojulo', 'script', 'recipes', '--in', str(out/'Original'))
    assert cli.snapshot(b, 'design') == initial
    replay(b, n+6, {RECORDS[n]['refs'][0]: ref})
    final = cli.snapshot(b, 'design')
    assert final[ref] == initial[ref]
    left, right = sorted(set(final) - {ref}, key=lambda r: final[r]['title'])
    for r in (left, right):
        assert detail(final[r]['manifest']) == detail(initial[ref]['manifest'])
    assert all(final[left]['manifest'].get(k) == final[right]['manifest'].get(k)
               for k in set(final[left]['manifest']) | set(final[right]['manifest']) if k != 'title')
    cli.get(b, 'mojulo', 'script', 'recipes', '--out', str(out/'Pair'), '--ref', left, '--ref', right)
    for folder in ('Original', 'Pair'):
        cli.get(test, 'mojulo', 'script', 'recipes', '--in', str(out/folder))
    assert cli.snapshot(test, 'design') == final
    for r, label in [(ref, 'Original'), (left, 'Square-A'), (right, 'Square-B')]:
        meta = cli.get(test, 'mojulo', 'call', 'export_model', '--json',
                       json.dumps(dict(ref=r, format='glb', lit=True)))
        path = out/(label+'.glb')
        shutil.copyfile(meta['path'], path)
        size = dimensions(path)
        assert size == [1200 if r == ref else 600, 600, 740], (label, size)
    # Exercise a real independent edit after reimport. Keep the delivered pair intact.
    target = '/build/tint' if 'build' in final[left]['manifest'] else '/extrudes/0/tint'
    patch = dict(ref=left, patch=[dict(op='set', path=target, value='#476FA1')], readout='summary')
    cli.get(test, 'mojulo', 'pack_diagram', 'update_sketch', '--json', json.dumps(patch))
    actual = cli.snapshot(test, 'design')
    assert actual[left] != final[left] and actual[right] == final[right] and actual[ref] == initial[ref]
    print('PASS', out.name, 'measurements and independent edit', flush=True)


def commission(n):
    out = output/NAMES[n-1]
    out.mkdir()
    with TemporaryDirectory() as tmp:
        a, b, test = [Path(tmp)/role for role in ('maker', 'successor', 'test')]
        for p in (a, b, test):
            p.mkdir()
        (adventure if n % 2 else tables)(n, a, b, test, out)


if __name__ == '__main__':
    if len(sys.argv) != 3 or not __debug__:
        sys.exit('Run python3 check.py STUDIO NEW_OUTPUT_DIRECTORY with assertions enabled')
    cli.bin_dir = Path(sys.argv[1]).resolve()/'node_modules/.bin'
    output = Path(sys.argv[2]).resolve()
    output.mkdir()
    with ThreadPoolExecutor(max_workers=3) as pool:
        list(pool.map(commission, range(1, 7)))
