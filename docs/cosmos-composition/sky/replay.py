"""Build in an ignored directory, leaving frozen study sources untouched."""
from pathlib import Path
import os, shutil, subprocess, sys

root = Path(__file__).resolve().parent
out = root / '.replay'
runtime = root / 'study-runtime'
out.mkdir(exist_ok=True)
os.environ.setdefault('CHROMIUM', os.getenv('CHROMIUM_PATH', '/tmp/chromium'))
for i in range(9,20):
    name = f's{i:02}'
    wd = out / name
    shutil.copytree(root / name, wd, dirs_exist_ok=True)
    def run(file):
        exe = sys.executable if file.endswith('.py') else 'node'
        subprocess.run([exe, file], cwd=wd, check=True)
    if i == 9:
        if '--quay' in sys.argv:
            for prev in ['s07','s08']:
                shutil.copytree(root / prev, out / 'studies' / prev, dirs_exist_ok=True)
            run('replay.py')
            run('build.py')
        continue
    if i in [10,11,12,13,14,15,18,19]:
        for f in runtime.glob('three*.js'):
            shutil.copyfile(f, wd / f.name)
        if i in [10,11]:
            module = wd / 'three.module.min.js'
            module.write_text(module.read_text().replace('from"./three.core.min.js"', 'from"core"'))
    if i in [16,18,19]:
        shutil.copytree(runtime / 'D09', wd / 'D09', dirs_exist_ok=True)
    if i in [10,11,17]:
        run('build.py')
    elif i in range(12,16):
        run('compile.py')
        run('verify.mjs')
    elif i == 16:
        for prev in ['s14','s15']:
            (wd / prev).mkdir(exist_ok=True)
            for file in ['physical.mjs','three.module.min.js','three.core.min.js']:
                shutil.copyfile(out / prev / file, wd / prev / file)
        run('run.mjs')
    else:
        shutil.copyfile(out / 's17/B.png', wd / 'B.png')
        run('build.py')
        run('verify.mjs')
        run('rain.mjs')
        if i == 19:
            shutil.copyfile(out / 's18/Sky-S18-Rain.json', wd / 'Sky-S18-Rain.json')
            run('delta.mjs')
            assert (wd / 'Sky-S19-Delta.json').read_bytes() == (root / name / 'Sky-S19-Delta.json').read_bytes()
        if '--rain' in sys.argv:
            run('compare.mjs')
            run('earth.mjs')
        if i == 19:
            run('build.py')
print('Open', out / 's19/Sky-S19.html')
