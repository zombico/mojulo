"""Run with Python 3, the two installed mojulo executables and a new output directory."""
from pathlib import Path
import subprocess, json, os, hashlib, shutil, sys
base = Path(__file__).resolve().parent
old, new, root = map(lambda s: Path(s).absolute(), sys.argv[1:4])
root.mkdir(parents=True, exist_ok=False)
cases = json.loads((base / 'cases.json').read_text())

def run(name, *args):
    d = root / name
    d.mkdir(exist_ok=True, parents=True)
    home = d / '.mojulo'
    p = subprocess.run([old if name in ('old', 'rollback') else new, *args], cwd=d, env=dict(PATH=os.environ['PATH'], HOME=str(d), MOJULO_HOME=str(home), MOJULO_HOST='chatgpt', MOJULO_SURFACE='box', MOJULO_UI_NO_FETCH='1', MOJULO_SEMANTIC_INDEX_DISABLED='1', npm_config_offline='true'), capture_output=True, text=True, timeout=100)
    if p.returncode:
        raise RuntimeError(p.stdout[:350] + p.stderr[:400])
    try:
        return json.loads(p.stdout)
    except json.JSONDecodeError:
        return p.stdout.strip()

def call(name, tool, args):
    return run(name, 'call', tool, '--json', json.dumps(args))

def save(name, c, stage='start'):
    fmt = c['format']
    ref = c['args']['ref']
    args = dict(ref=ref, format=fmt)
    if fmt == 'svg':
        args['write'] = True
    if fmt == 'stl':
        args['union'] = True
    o = call(name, 'export_model', args)
    print(name, ref, str(o)[:155], flush=True)
    target = root / name / stage / (ref + '.' + fmt)
    target.parent.mkdir(exist_ok=True)
    src = Path(o['path'])
    shutil.copyfile(src, target)
    return hashlib.sha256(target.read_bytes()).hexdigest()

def planned(ref, m):
    if ref == 'parts-tray':
        return [('/source', m['source'].replace('length = 100;', 'length = 110;'))]
    if ref == 'workshops_by_region':
        return [(f'/marks/{i}/fill', '#bd6426') for i, v in enumerate(m['marks']) if v.get('role') == 'south']
    if ref == 'cedar_cottage':
        return [('/windows', False)]
    if ref == 'slip_cobalt':
        return [(f'/blocks/{i}/at/1', round(m['blocks'][i]['at'][1] + 0.2, 4)) for i in range(15, 31)]

def revise(c):
    ref = c['args']['ref']
    p = root / 'copy/before' / (ref + '.json')
    m = json.loads(p.read_text())['manifest']
    plan = planned(ref, m)
    assert plan
    args = dict(ref=ref, patch=[dict(op='set', path=k, value=v) for k, v in plan], readout='changed')
    print(str(call('copy', 'update_sketch', args))[:120], flush=True)
    print(save('copy', c, 'after-files'), flush=True)
assert '3.3.0' in run('old', '--version')
for name in ['old', 'copy']:
    if name == 'copy':
        assert '4.0.0' in run('copy', '--version')
    run(name, 'orient')
    for c in cases:
        if name == 'old':
            assert call(name, c['tool'], c['args'])['ok']
            if c['format'] == 'svg':
                continue
        save(name, c)
    run(name, 'script', 'recipes', '--out', str(root / name / 'before'))
    if name == 'old':
        shutil.copytree(root / 'old/.mojulo', root / 'copy/.mojulo')
        shutil.copytree(root / 'old/.mojulo', root / 'rollback/.mojulo')
        run('rollback', 'script', 'recipes', '--out', str(root / 'rollback/before'))
        pkg = old.resolve().parent.parent
        subprocess.run(['node', base / 'chart.mjs', pkg, root / 'old/before/workshops_by_region.json', root / 'old/start/workshops_by_region.svg'], cwd=root, env=dict(PATH=os.environ['PATH'], HOME=str(root), MOJULO_HOME=str(root / 'rollback/.mojulo')), check=True)
for c in cases:
    revise(c)
run('copy', 'script', 'recipes', '--out', str(root / 'copy/after'))
from struct import unpack_from
import xml.etree.ElementTree as ET

def sha(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()

def size(p):
    b = p.read_bytes()
    n = unpack_from('<I', b, 80)[0]
    assert n * 50 + 84 == len(b)
    v = [unpack_from('<3f', b, 96 + i * 50 + 12 * j) for i in range(n) for j in range(3)]
    return [max(k) - min(k) for k in zip(*v)]
rows = []
for c in cases:
    ref = c['args']['ref']
    f = ref + '.json'
    out = ref + '.' + c['format']
    src, back, before, after = [json.loads((root / folder / f).read_text()) for folder in ['old/before', 'rollback/before', 'copy/before', 'copy/after']]
    assert src == back and dict(src, written_by=before['written_by']) == before
    assert src['minted_version'] == after['minted_version'] == '3.3.0'
    assert src['ref'] == after['ref'] and src['title'] == after['title']
    paths = [root / folder / out for folder in ['old/start', 'copy/start', 'copy/after-files']]
    h = list(map(sha, paths))
    assert (h[0] == h[1]) == (c['format'] != 'html') and h[1] != h[2]
    if out.endswith('stl'):
        assert [size(p) for p in paths] == [[100, 60, 20], [100, 60, 20], [110, 60, 20]]
    if out.endswith('svg'):
        aa, bb = [list(ET.parse(p).iter()) for p in paths[1:]]
        assert len(aa) == len(bb) and len([1 for a, b in zip(aa, bb) if a.attrib != b.attrib]) == 1
    m = before['manifest']
    for path, v in planned(ref, m):
        parent = m
        for k in path.split('/')[1:-1]:
            parent = parent[int(k) if isinstance(parent, list) else k]
        k = path.split('/')[-1]
        parent[int(k) if isinstance(parent, list) else k] = v
    if out.endswith('svg'):
        assert after['manifest'].pop('neoRembrandt')['sourceMarkCount'] == 21
        for i, mark in enumerate(after['manifest']['marks']):
            assert mark.pop('source') is True and mark.pop('sourceIndex') == i
    assert m == after['manifest'], ref
    rows.append(dict(ref=ref, format=c['format'], sha256=h))
print(json.dumps(rows, indent=2))
