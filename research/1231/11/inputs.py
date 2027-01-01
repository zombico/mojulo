"""Extract only the original fixture and request data. No previous visits or journals."""
import hashlib, shutil, sys, zipfile
from pathlib import Path

source = Path(sys.argv[1])
assert hashlib.file_digest(source.open('rb'), 'sha256').hexdigest() == 'b35afd2baaf298c00ab873b94e3d0e1605a8cb76d03ca079e677a2334bea5450'
out = Path(sys.argv[2]).resolve()
out.mkdir(parents=True, exist_ok=False)
names = ['baseline','comparison','stress','start','source-1','source-3','source-5','source-7','edit-1','edit-2','edit-3']
with zipfile.ZipFile(source) as z:
    files = ['original.mjs'] + ['check/'+name+'.json' for name in names]
    files += [f'visits/{i}/request.txt' for i in [*range(1,11),13,14]]
    for name in files:
        (out/name).parent.mkdir(parents=True, exist_ok=True)
        (out/name).write_bytes(z.read(name))
for f in ['seed.mjs','audit.mjs','go.py','coverage04.py','monitor.py','prepare.py','stats.py','visit.py','replay.mjs','stress.mjs','score.py']:
    shutil.copyfile(Path(__file__).with_name(f),out/f)
