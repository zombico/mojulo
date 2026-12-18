from pathlib import Path
import itertools,json,shutil,subprocess,sys,tempfile
plan=json.load(open('plan.json'))
tests=[]
with tempfile.TemporaryDirectory() as tmp:
    path=Path(tmp)
    for name in ['simulate.py','pick.xml']:
        shutil.copy(name,path)
    for order in itertools.permutations(plan['cycles']):
        (path/'plan.json').write_text(json.dumps(dict(plan,cycles=order)))
        subprocess.run([sys.executable,'simulate.py'],cwd=path,check=True,stdout=subprocess.DEVNULL)
        checks=json.load(open(path/'run.json'))['checks']
        tests.append(dict(order=[c['bin'] for c in order],checks=checks))
        print(tests[-1]['order'],max(c['home_error_mm'] for c in checks))
    # Negative control. A frictionless payload cannot be transported by side contact.
    s=(path/'simulate.py').read_text().replace("friction='0.7 0.005 0.0001'","friction='0 0 0'")
    (path/'simulate.py').write_text(s)
    attempt=subprocess.run([sys.executable,'simulate.py'],cwd=path,capture_output=True,text=True)
    if attempt.returncode==0 or 'Failed delivery' not in attempt.stderr:raise RuntimeError('Negative control failed',attempt.stderr)
    print('Low friction rejected')
Path('verification.json').write_text(json.dumps(dict(trials=tests,frictionless_rejected=True),indent=2))
