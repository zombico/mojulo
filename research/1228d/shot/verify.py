"""Replay the numeric rotations and, with --render, frame 22 of the trusted Survey."""
import hashlib, json, os, shutil, subprocess, sys, tempfile
from pathlib import Path

here = Path(__file__).resolve().parent
def run(*args):
    subprocess.run([sys.executable,*args],check=True)

def read(p):
    return json.loads(Path(p).read_text())

def verify():
    run('light.py')
    run('learn.py')
    for row in Path('locked.sha256').read_text().splitlines():
        want, path = row.split()
        assert hashlib.sha256(Path(path).read_bytes()).hexdigest()==want, path
    assert read('light.json')['winner']=='C2'
    print('PASS C2 selection and A2 to A5 frozen numerical track')
    if '--render' not in sys.argv:
        return
    os.environ['SPOT']='1'
    run('capture.py','start')
    run('capture.py','return')
    run('price/shoot.py',os.environ['SURVEY'],'old','22')
    run('price/shoot.py',os.environ['SURVEY'],'C','22')
    a1,a2,a5=map(read,['first/122.json','first/222.json','last/522.json'])
    assert a1['feet']==a2['feet']==a5['feet']
    assert a2['eye']!=a5['eye'] and a2['core']!=a5['core']
    old,new=map(read,['price/captures/old/022.json','price/captures/C/022.json'])
    assert old['muzzle']==new['muzzle']
    assert len({r['t'] for r in [a1,a2,a5,old,new]})==1
    assert all(r['spent']==6 for r in [a1,a2,a5,old,new])
    assert (old['triangles'],old['calls'],new['triangles'],new['calls'])==(322019,75,302303,73)
    assert new['receipt']['denied']==0
    print('PASS five WebGL 2 frames, fixed feet and matched budgets')

if __name__=='__main__':
    with tempfile.TemporaryDirectory() as tmp:
        shutil.copytree(here,tmp,dirs_exist_ok=True,ignore=shutil.ignore_patterns('tmp','first','last','captures','temp-*'))
        os.chdir(tmp)
        verify()
