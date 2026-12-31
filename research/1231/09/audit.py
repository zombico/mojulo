"""Verify the candidate packages, version locks, launcher pins and installed bytes."""
import base64
import hashlib
import json
from pathlib import Path
import sys
import tarfile
import zipfile
from build import CORE, ROOT, KIT, VERSION, digest

media, kit = (Path(p).resolve() for p in sys.argv[1:])
modules = kit/'studio/node_modules'
read = lambda p: json.loads(p.read_text())
sums = {}
for line in (media/'SHA256SUMS').read_text().splitlines():
    sha, name = line.split('  ')
    assert digest((media/name).read_bytes()) == sha
    sums[name] = sha
assert len(sums) == 3
for host in ['Work','Claude']:
    with zipfile.ZipFile(media/f'Mojulo-{host}-{VERSION}.zip') as z:
        assert z.testzip() is None
        if host=='Work':
            assert sums[KIT+'.zip'].encode() in z.read('skills/mojulo/scripts/candidate.sh')
            manifest = json.loads(z.read('plugin.json'))
        else:
            listing = json.loads(z.read('.claude-plugin/marketplace.json'))['plugins'][0]
            manifest = json.loads(z.read(str(Path(listing['source'])/'.claude-plugin/plugin.json')))
            assert manifest['name'] == listing['name']
        assert manifest['version']==VERSION
lines = (kit/'SHA256SUMS').read_text().splitlines()
for line in lines:
    sha, name = line.split('  ./')
    assert digest((kit/name).read_bytes())==sha
counts = {}
for lib in ['mojulo','mojulo-ui','@mojulo/world-runtime']:
    folder = modules/lib
    meta = read(folder/'package.json')
    assert meta['name']==lib and meta['version']==VERSION
    assert folder.resolve().is_relative_to(modules)
    for key in ('offline-lock.json','registry-lock.json'):
        package = read(kit/key)['packages']['node_modules/'+lib]
        assert package['version']==VERSION
        archive = kit/'packages'/Path(package['resolved']).name
        assert package['integrity']=='sha512-'+base64.b64encode(hashlib.sha512(archive.read_bytes()).digest()).decode()
    count=0
    with tarfile.open(archive) as src:
        for info in src:
            if not info.isfile():
                continue
            name = info.name.removeprefix('package/')
            output = folder/name
            assert output.resolve().is_relative_to(folder.resolve())
            assert output.read_bytes()==src.extractfile(info).read(), name
            count+=1
    counts[lib] = count
for key in CORE:
    assert (modules/'mojulo'/key).read_bytes()==(ROOT/'control'/key).read_bytes()
runtime = modules/'@mojulo/world-runtime'
for name in ('stage-node','stage-compiler','golden','stage-matter','motion/bake','browser/stage-view','standalone'):
    file = f'world/{name}.mjs'
    assert (runtime/file).read_bytes()==(ROOT/file).read_bytes()
assert read(modules/'mojulo/package.json')['dependencies']['@mojulo/world-runtime']==VERSION
assert read(modules/'mojulo-ui/package.json')['dependencies']['mojulo']==VERSION
print(json.dumps(dict(version=VERSION,checkedKitFiles=len(lines),files=counts,
                      coreInputs=len(CORE),archives=sums),indent=2))
