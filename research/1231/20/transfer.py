"""Close an operator's session. Give the next operator only the frozen output directory."""
from pathlib import Path
import sys,json,hashlib,shutil
root=Path(sys.argv[1]).resolve()
side=sys.argv[2]
assert side in ('maker','heir')
n='2' if side=='maker' else '1'
home=root/side
log=home/'logs'/n
calls=json.loads((log/'calls.json').read_text())
assert 0<len(calls)<=6 and all(c['exit'] is not None for c in calls)
(log/'closed').touch()
i=int(sys.argv[3])
assert 1<=i<=len(calls) and calls[i-1]['exit']==0
def digest(p):return hashlib.sha256(p.read_bytes()).hexdigest()
page=log/f'page-{i}.html'
recipe=log/f'recipe-{i}.json'
dest=root/('parcel' if side=='maker' else 'revised')
assert not dest.exists()
# The adapter retains successive HTML and recipes. Select only the actual delivered export.
files=[p.parent for p in (home/'homes'/n/'state/data/outcomes').glob('*/world.html')
       if digest(p)==digest(page) and digest(p.with_name('recipe.json'))==digest(recipe)]
assert len(files)==1
source=files[0]
allowed={'README.md','world.html','recipe.json'}
assert all(p.is_file() and not p.is_symlink() for p in source.iterdir())
if side=='maker':
    assert not (root/'heir/homes').exists()
archive=None
if len(sys.argv)>4:
    from zipfile import ZipFile
    ticket=int(sys.argv[4])
    assert calls[ticket-1]['exit']==0
    reply=(log/f'reply-{ticket}').read_text()
    path=source/(source.name+'.zip')
    assert str(path) in reply
    allowed.add('model.glb')
    with ZipFile(path) as z:
        assert sorted(z.namelist())==sorted(allowed)
        for name in allowed:
            assert z.read(name)==(source/name).read_bytes()
        z.extractall(dest)
    archive=dict(call=ticket,sha256=digest(path),bytes=path.stat().st_size)
else:
    dest.mkdir()
    for name in allowed:shutil.copyfile(source/name,dest/name)
hashes={name:digest(source/name) for name in sorted(allowed)}
assert all(digest(dest/name)==h for name,h in hashes.items())
receipt=dict(ref=source.name,call=i,files=hashes,archive=archive)
(root/f'{side}.json').write_text(json.dumps(receipt,indent=2))
print(receipt)
