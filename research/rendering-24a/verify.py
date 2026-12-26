"""Check the original eight local archives without executing or unpacking them."""
from hashlib import sha256
from io import BytesIO
from pathlib import Path
from sys import argv
from zipfile import ZipFile
import json

base = Path(__file__).resolve().parent
if len(argv) != 2:
    raise SystemExit("Supply the directory containing the source ZIPs")
for name, source in json.loads((base / 'sources.json').read_text()).items():
    path = Path(argv[1]) / name
    def check(data, digest, label):
        if sha256(data).hexdigest() != digest:
            raise ValueError(f"Source mismatch in {name} at {label}")
    check(path.read_bytes(), source['sha256'], 'archive')
    with ZipFile(path) as outer:
        container = BytesIO(outer.read(source['nested'])) if 'nested' in source else path
        with ZipFile(container) as archive:
            for member, link in source['members'].items():
                original = archive.read(member)
                landed = (base / link['path']).read_bytes()
                check(original, link['original'], member)
                check(landed, link['landed'], link['path'])
                if link['mode'] == 'existing' and original.rstrip() != landed.rstrip():
                    raise ValueError(member)
                if link['mode'] == 'exact' and original != landed:
                    raise ValueError(member)
    print('PASS', name)
