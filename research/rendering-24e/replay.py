"""Re-score archived inputs with Python 3.12, NumPy, Pillow, SciPy and Node 24.
Run only with the reviewed catalog and trusted original archives, without -O.
"""
import hashlib
import json
import statistics
import subprocess
import sys
import tempfile
import zipfile
from pathlib import Path

here = Path(__file__).resolve().parent
catalog = {r['archive']: r for r in json.loads((here/'catalog.json').read_text())}
roots = list(map(Path, sys.argv[1:]))
if not roots or not __debug__:
    raise SystemExit('python replay.py DIR [DIR...]')
mean = lambda series: round(statistics.mean(series), 6)

def source(name):
    path = next((d/name for d in roots if (d/name).is_file()), None)
    if not path:
        raise FileNotFoundError(name)
    with path.open('rb') as stream:
        if hashlib.file_digest(stream,'sha256').hexdigest() != catalog[name]['sha256']:
            raise ValueError('Archive changed: '+name)
    return zipfile.ZipFile(path)

# No fresh camera captures. Recompute from the original 16 high/low pairs.
with source('Catapult-SR-01.zip') as z, tempfile.TemporaryDirectory() as td:
    for name in ['measure.py']+[f'{i}-{j}.png' for i in range(16) for j in [0,1]]:
        (Path(td)/name).write_bytes(z.read(name))
    lines = subprocess.check_output([sys.executable,'-I','measure.py'],cwd=td,text=True).splitlines()
    frames = [json.loads(line.split(' ',1)[1]) for line in lines]
    assert len(frames)==16
    sr = {label:dict(mae=mean(f[i][0] for f in frames),revealStable=frames[8][i][1],
                     revealChanged=frames[8][i][2])
          for i,label in enumerate(['bilinear','discard','keep','notice','residual'])}
    assert sr['notice']['mae'] < sr['discard']['mae'] < sr['keep']['mae']
    assert sr['keep']['revealChanged'] > 7*sr['notice']['revealChanged']

with source('Virtual-Illumination-01.zip') as z:
    rows = json.loads(z.read('rows.json'))
    assert len(rows)==32 and sum(r[0] for r in rows)==32768
    vi1 = {}
    for k,mode in [(2,'reset'),(4,'keep')]:
        times = [json.loads(l.split(' ',2)[2]) for l in z.read(mode+'.log').decode().splitlines()]
        assert [r[0] for r in times]==[r[0] for r in rows]
        vi1[mode] = dict(error=mean(r[k] for r in rows),temporal=mean(r[k+1] for r in rows[1:]),
                         archivedSeconds=round(sum(t[3] for t in times),3))
seeds = range(70331,70336)
with source('Virtual-Illumination-02.zip') as z:
    rows = [row for i in seeds for row in json.loads(z.read(f'check{i}.json'))]
    vi2 = {}
    for mode in sorted({row[0] for row in rows}):
        group = [row for row in rows if row[0]==mode]
        assert len(group)==5
        vi2[mode] = dict(error=mean(r[2] for r in group),hiddenReturn=mean(r[3] for r in group),
                         samePurchasesNoHistory=mean(r[4] for r in group))

with source('Virtual-Illumination-03.zip') as z:
    route = json.loads(z.read('summary.json'))['route']
    returns = [i for i,c in enumerate(route) if i and c!=route[i-1] and c in route[:i]]
    vi3 = {}
    for mode in ['keep','reset','prior','uniform','local']:
        runs = [json.loads(z.read(f'{mode}{i}.json')) for i in seeds]
        assert all(len(run)==len(route)==32 for run in runs)
        vi3[mode] = dict(error=mean(r['err'] for run in runs for r in run),
                         returns=mean(run[i]['err'] for run in runs for i in returns),
                         firstNorth=mean(run[24]['err'] for run in runs))
    assert vi3['prior']['error'] < vi3['keep']['error']

# Shared reference vs inherited variant is determined by bytes.
def pair(i,role):
    files=catalog[f'Catapult-GPU-{i}.zip']['lineage']
    return [files[role+'/'+n+'.js'] for n in ('view','surface')]
for i in (19,20,21,22,23):
    assert pair(i,'reference')==pair(min(21,i-1),'candidate')
assert pair(22,'candidate')!=pair(23,'reference')
with source('Catapult-GPU-23.zip') as z:
    for line in z.read('lock.txt').decode().splitlines():
        digest,name=line.split()
        assert hashlib.sha256(z.read(name)).hexdigest()==digest
    poses={}
    for key in ('walk','views','turn','dial','edge','steep'):
        poses.update(json.loads(z.read('logs/'+key+'.json')))
    assert all(a<=b for p in poses.values() for a,b in zip(p['tri'],p['cap'],strict=True))
    repeats=[p['checks'] for p in poses.values() if 'checks' in p]
    assert len(poses)==109 and len(repeats)==11 and all(x==[[0,0],[0,0]] for x in repeats)
    gpu23=dict(poses=len(poses),repeats=len(repeats),calls=sum(p['calls'] for p in poses.values()),
               **{k:sum(sum(p[k]) for p in poses.values()) for k in ('tri','cap')})
for i,log in [(26,'result26.txt'),(28,'results.txt')]:
    with source(f'Catapult-GPU-{i}.zip') as z, tempfile.TemporaryDirectory() as td:
        actual=subprocess.check_output(['node','--input-type=module'],cwd=td,input=z.read(f'gpu{i}.mjs'))
        assert actual.split()==z.read(log).split()
print(json.dumps(dict(sr=sr,vi1=vi1,vi2=vi2,vi3=vi3,gpu23=gpu23,gpuPolicyReplays=[26,28]),indent=2))
