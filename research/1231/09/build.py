"""Make an offline local candidate. Never read an installed studio or the user's data."""
import base64
import gzip
import hashlib
import io
import json
from pathlib import Path
import subprocess
import sys
import tarfile
import tempfile
import zipfile

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
OLD = '4.0.0-rc.3.f06e.1'
VERSION = '4.0.0-rc.4.1231.1'
BASE = '0564a791906a94f0b0ce96d1251c4bc19231f035540c8d49f11a675b69384c22'
CORE = (
    'lib/mcp/server.js', 'lib/mcp/catalysts/fit-sand-surface.md',
    'lib/mcp/tools/sketches.js', 'lib/mcp/tools/sketch-model-export.js',
    'lib/mcp/tools/visual-observation.js', 'lib/graph/sketch-vocab/stage.md',
    'lib/graph/sketch-vocab/greybox.md', 'lib/graph/era/stage.js',
    'lib/graph/form/room-light.js'
)
KIT = f'Mojulo-{VERSION}'


def digest(data):
    return hashlib.sha256(data).hexdigest()


def encoded(data):
    return (json.dumps(data, indent=2, ensure_ascii=False)+'\n').encode()


def zip_bytes(data):
    return zipfile.ZipFile(io.BytesIO(data))


def archive(path, entries):
    with zipfile.ZipFile(path, 'x') as output:
        for key, raw in sorted(entries.items()):
            output.writestr(zipfile.ZipInfo(key), raw)


def tar(data, previous, edits):
    # Add missing entries before installation. The original core predates
    # observation and the two recipe cards. Keep executable modes intact.
    buffer = io.BytesIO()
    pending = dict(edits)
    with tarfile.open(fileobj=io.BytesIO(data), mode='r:gz') as src, \
            gzip.GzipFile(fileobj=buffer, mode='wb', mtime=0, compresslevel=6) as gz, \
            tarfile.open(fileobj=gz, mode='w|') as dst:
        for item in src:
            if not item.isfile():
                dst.addfile(item)
                continue
            name = item.name.removeprefix('package/')
            raw = pending.pop(name) if name in pending else src.extractfile(item).read()
            if name in ('package.json','standalone/package.json','README.md'):
                raw = raw.replace(previous.encode(), VERSION.encode())
            item.size = len(raw)
            dst.addfile(item, io.BytesIO(raw))
        for name, raw in sorted(pending.items()):
            entry = tarfile.TarInfo('package/'+name)
            entry.size = len(raw)
            dst.addfile(entry, io.BytesIO(raw))
    return buffer.getvalue()


def build(source, destination):
    if hashlib.file_digest(source.open('rb'), 'sha256').hexdigest() != BASE:
        raise ValueError('Use the exact F06E test kit')
    destination.mkdir(parents=True, exist_ok=False)
    with zipfile.ZipFile(source) as outer:
        with zip_bytes(outer.read('Mojulo-'+OLD+'.zip')) as z:
            prefix = f'Mojulo-{OLD}/'
            payload = {k[len(prefix):]:z.read(k) for k in z.namelist() if k.startswith(prefix) and not k.endswith('/')}
        plugins = {name:outer.read(f'Mojulo-{name}-{OLD}.zip') for name in ['Work','Claude']}
        start = outer.read('START-HERE.md').decode()
    payload.pop('SHA256SUMS')
    payload['world.test.mjs'] = (ROOT/'packages/recovery-candidate/world.test.mjs').read_bytes()
    for key in ['version.mjs','project.json','README.md','offline-lock.json','registry-lock.json']:
        payload[key] = payload[key].replace(OLD.encode(),VERSION.encode())
    guide = payload['README.md'].decode().splitlines()
    guide[4] = ('This 1231 candidate contains the consolidated world runtime and the studio capture and '
                'recipe guides used in the creative trial. The compiled dashboard is inherited from RC.3. '
                'Use mojulo orient after installation. Set MOJULO_CHROMIUM to the absolute path of a '
                'compatible local Chromium for observed exports. A file receipt does not verify its image. '
                'Portrait builds and terrain previews may exceed the tool deadline. This is a local test kit.')
    payload['README.md'] = ('\n'.join(guide)+'\n').encode()
    edits = {name:(ROOT/'control'/name).read_bytes() for name in CORE}
    for name in ['mojulo','mojulo-ui']:
        changes = dict(edits) if name=='mojulo' else {}
        changes['README.md'] = payload['README.md']
        payload[f'packages/{name}-{VERSION}.tgz'] = tar(payload.pop(f'packages/{name}-{OLD}.tgz'), OLD, changes)
    payload.pop(f'packages/mojulo-world-runtime-{OLD}.tgz')
    with tempfile.TemporaryDirectory() as tmp:
        packed = json.loads(subprocess.check_output(['node',ROOT/'packages/world-runtime/pack.mjs',tmp],cwd=ROOT))
        runtime = Path(packed['archive']).read_bytes()
        payload[f'packages/mojulo-world-runtime-{VERSION}.tgz'] = tar(runtime, packed['version'], {})
    for key in ['offline-lock.json','registry-lock.json']:
        lock = json.loads(payload[key])
        for item in lock['packages'].values():
            url = item.get('resolved','')
            if url.startswith('file:../packages/'):
                item['integrity'] = 'sha512-'+base64.b64encode(hashlib.sha512(payload[url[8:]]).digest()).decode()
        payload[key] = encoded(lock)
    payload['SHA256SUMS'] = ''.join(f'{digest(v)}  ./{k}\n' for k,v in sorted(payload.items())).encode()
    path = destination/(KIT+'.zip')
    archive(path, {KIT+'/'+k:v for k,v in payload.items()})
    kit_sha = hashlib.file_digest(path.open('rb'),'sha256').hexdigest()
    del payload
    for name, old_data in plugins.items():
        with zip_bytes(old_data) as z, zipfile.ZipFile(destination/f'Mojulo-{name}-{VERSION}.zip','x') as out:
            for info in z.infolist():
                data = z.read(info)
                if info.filename.endswith(('.json','.sh','.md')):
                    data = (data.decode().replace(OLD, VERSION)
                            .replace('82d96301acbc1b1217b1f8d9f50209f703c5eb7a6a2c059614cfdd348be8a589',kit_sha)
                            .replace('1228f-consolidated/research/1228f/packaged','1231-consolidated/research/1231/09')
                            .replace('F06E','1231').encode())
                    if info.filename.endswith('.json'):
                        json.loads(data)
                    if info.filename.endswith('.sh'):
                        subprocess.run(['bash','-n'],input=data,check=True)
                out.writestr(info,data)
    with zipfile.ZipFile(destination/f'Mojulo-Work-{VERSION}.zip') as z:
        assert kit_sha.encode() in z.read('skills/mojulo/scripts/candidate.sh')
    (destination/'START-HERE.md').write_text(start.replace(OLD,VERSION).replace('F06E','1231').replace(
        '## Studio or Claude','Use the CLI and local MCP routes for this evaluation. Portrait creation and river observation remain open. The workshop still needs material and placement checks. No stable install is replaced.\n\n## Studio or Claude'))
    sums = ''.join(f'{digest(p.read_bytes())}  {p.name}\n' for p in sorted(destination.glob('*.zip')))
    (destination/'SHA256SUMS').write_text(sums)
    print(sums, end='')


if __name__ == '__main__':
    build(*map(Path, sys.argv[1:]))
