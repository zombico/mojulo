"""Rebuild the two Earth 10 beds and sample the original CPU drawing passes."""
import csv, hashlib, os, shutil, subprocess, sys, tempfile
from pathlib import Path

here = Path(__file__).resolve().parent
earth = here.parents[1] / '1228b/earth-10'
def run(*args, **options):
    subprocess.run(args, check=True, **options)

def digest(path):
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()

def verify():
    run('node', earth/'survey.mjs')
    run('node', 'wind-cache.mjs')
    assert digest('wind.bin') == '7c77b6ba7911be3b3ae3a60c9dd2b87318cc7d4bfde281832c03893dbec6d957'
    original = (earth/'bed.py').read_text()
    changed = original.replace('default_rng(1555)', 'default_rng(1793)').replace('rock=np.clip','base=base+2.7*field(32)\nrock=np.clip',1)
    for name, model, expected in [
        ('one',original,'089d6de27ff36ca833b27eb5ceabb7992d14e461f9d6e409a72442fcb20a83ee'),
        ('two',changed,'2a8f8993ebb1fc5b6dde537153e4257b30689306759ed9b608c84b31990f6f19')
    ]:
        Path('model.py').write_text(model)
        run(sys.executable,'model.py')
        path=Path('new.bin').rename(name+'.bin')
        assert digest(path) == expected, (name,digest(path))
    pictures=set()
    for artist in 'abc':
        run('g++','-std=c++17','-O3','-fopenmp','-fno-math-errno',artist+'.cpp','-o',artist)
        with open('frames.rgb','wb') as frames:
            run('./'+artist,'1','one.bin',artist,artist,stdout=frames)
        assert Path('frames.rgb').stat().st_size == 4*960*540*3
        pictures.add(digest('frames.rgb'))
    assert len(pictures)==3
    Path('out').mkdir()
    run(sys.executable,'construct.py')
    for name in ['one','two']:
        run('./paired', name, '600' if '--full' in sys.argv else 'sample')
        with open('out/'+name+'.csv') as f:
            rows=list(csv.DictReader(f))
        assert len(rows)==(600 if '--full' in sys.argv else 4)*8
        assert all(int(r['changed'])==0 for r in rows if r['tag'] in ['late','keep'])
        for artist in ['amber','beech','cedar']:
            selected=[r for r in rows if r['tag']==artist]
            assert any(0<int(r['upgraded'])<int(r['tufts']) and int(r['changed'])>0 for r in selected)
        print(name, len(rows), 'policy frames, identical depth control, selective upgrades verified')

if __name__=='__main__':
    with tempfile.TemporaryDirectory() as tmp:
        shutil.copytree(here,tmp,dirs_exist_ok=True)
        os.chdir(tmp)
        verify()
