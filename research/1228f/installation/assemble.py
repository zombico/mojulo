"""Build a local evaluation kit from a trusted, pinned RC.3 archive. Python 3.12."""
from pathlib import Path
from base64 import b64encode
from hashlib import sha256, sha512
from io import BytesIO
import gzip
import json
import sys
import tarfile
import zipfile

ROOT = Path(__file__).resolve().parents[3]
OLD = '4.0.0-rc.3'
NEW = '4.0.0-rc.3.f06a.2'
CORE = ['lib/mcp/server.js', 'lib/mcp/tools/context.js', 'lib/mcp/tools/prime-world.js', 'scripts/recipes.mjs']
CORE += ['scripts/mcp-cli.mjs', 'lib/mcp/tools/diagram.js',
         'lib/mcp/tools/sketch-model-export.js', 'lib/graph/gameworld/gameworld-cards.js']
WORLD = ['world/'+name+'.mjs' for name in ('browser/client','constitution','earth','pixels','scene','turn')]
CHANGES = {
    'mojulo': {p:'control/'+p for p in CORE},
    'mojulo-ui': {'standalone/'+p:'control/'+p for p in CORE[1:3]+['lib/mcp/tools/diagram.js']},
    'mojulo-world-runtime': {p:p for p in WORLD}
}

def package(data, edits, old=OLD, new=NEW):
    sink = BytesIO()
    pending = dict(edits)
    with tarfile.open(fileobj=BytesIO(data), mode='r:gz') as src, gzip.GzipFile(fileobj=sink, mode='wb', mtime=0, compresslevel=6) as gz, tarfile.open(fileobj=gz,mode='w|') as out:
        for m in src:
            if not m.isfile():
                out.addfile(m)
                continue
            name = m.name.removeprefix('package/')
            raw = src.extractfile(m).read()
            if name in pending:
                raw = (ROOT/pending.pop(name)).read_bytes()
            if name in ('package.json','standalone/package.json','README.md'):
                raw = raw.replace(old.encode(),new.encode())
            m.size = len(raw)
            out.addfile(m, BytesIO(raw))
    if pending:
        raise ValueError(pending)
    return sink.getvalue()

SUMS = '3720acfe10d58e8f815d626d03f06d48afe6d8e69efcc9b76145a9d0b9c6b944'
def build(source, dest, old=OLD, new=NEW, changes=CHANGES, expected=SUMS, note=None):
    with zipfile.ZipFile(source) as z:
        prefix = 'Mojulo-'+old+'/'
        files = {p[len(prefix):]:z.read(p) for p in z.namelist() if p.startswith(prefix) and not p.endswith('/')}
    sums = files.pop('SHA256SUMS')
    if sha256(sums).hexdigest() != expected:
        raise ValueError('Expected the pinned '+old+' archive')
    for line in sums.decode().splitlines():
        digest, name = line.split('  ./')
        if sha256(files[name]).hexdigest() != digest:
            raise ValueError(name)
    if len(sums.splitlines()) != len(files):
        raise ValueError('Unexpected kit contents')
    for name in ('README.md','project.json','version.mjs','registry-lock.json','offline-lock.json'):
        files[name] = files[name].replace(old.encode(), new.encode())
    if note is not None:
        files['README.md'] = files['README.md'].replace(*note)
    else:
        files['README.md'] = files['README.md'].replace(b'## Install\n',b'Mojulo is a 3D creative studio for your agent. Start with `mojulo orient` after installation to find model, world, game, exhibit, motion and sound tools. This local F06A build includes the Form updates to RC.3. No registry release.\n\n## Install\n')
    for name, edits in changes.items():
        path = 'packages/'+name+'-'+new+'.tgz'
        files[path] = package(files.pop(path.replace(new,old)), edits, old, new)
    for filename in ('registry-lock.json','offline-lock.json'):
        lock = json.loads(files[filename])
        for item in lock['packages'].values():
            url = item.get('resolved','')
            if url.startswith('file:../packages/'):
                item['integrity'] = 'sha512-'+b64encode(sha512(files[url[8:]]).digest()).decode()
        files[filename] = (json.dumps(lock,indent=2,ensure_ascii=False)+'\n').encode()
    files['SHA256SUMS'] = ''.join(f'{sha256(files[k]).hexdigest()}  ./{k}\n' for k in sorted(files)).encode()
    with zipfile.ZipFile(dest,'x') as z:
        for name,body in sorted(files.items()):
            z.writestr(zipfile.ZipInfo('Mojulo-'+new+'/'+name),body)
    print(sha256(dest.read_bytes()).hexdigest(),dest)

if __name__ == '__main__':
    build(*map(Path,sys.argv[1:]))
