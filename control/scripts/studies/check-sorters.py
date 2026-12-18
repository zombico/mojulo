"""Build both plans and run the optional M40 and A3 simulation checks."""
from pathlib import Path
import json
import shutil
import subprocess
import sys
import tempfile

STUDIES = Path(__file__).resolve().parent
CART = STUDIES / 'cartesian'
ARM = STUDIES / 'articulated'


def check(root, study, planner):
    out = root / study.name
    out.mkdir()
    shutil.copy(CART / 'pick.xml', out)
    subprocess.run(['node', STUDIES.parent / planner, CART / 'job.json',
                    out / 'plan.json'], cwd=out, check=True)
    shutil.copy(study / 'simulate.py', out)
    subprocess.run([sys.executable, 'simulate.py'], cwd=out, check=True)
    if study == CART:
        subprocess.run([sys.executable, study / 'permutations.py'], cwd=out, check=True)
        report = json.loads((out / 'verification.json').read_text())
        if len(report['trials']) != 6 or not report['frictionless_rejected']:
            raise RuntimeError('Incomplete Cartesian checks')
    else:
        subprocess.run([sys.executable, 'simulate.py', '--balanced'], cwd=out, check=True)
        subprocess.run(['node', study / 'screen.mjs'], cwd=out, check=True)
        report = json.loads((out / 'screen.json').read_text())
        if len(report) != 2 or any(len(row['joints']) != 3 for row in report):
            raise RuntimeError('Incomplete arm motor screens')


if __name__ == '__main__':
    with tempfile.TemporaryDirectory() as tmp:
        check(Path(tmp), CART, 'cartesian-sort.mjs')
        check(Path(tmp), ARM, 'arm-sort.mjs')
    print('Both sorter simulation studies passed')
