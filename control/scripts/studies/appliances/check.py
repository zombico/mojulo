"""Exercise both default exports and the optional viewer extension."""
import json
import tempfile
import zipfile
from pathlib import Path
from export import assemble, digest, panel, write

with tempfile.TemporaryDirectory() as tmp:
    archives = []
    for key in ['folder', 'groundskeeper']:
        files = assemble(key)
        data = json.loads(files['lineage.json'])
        assert b'Design credits' in panel(data, data['studies'][key])
        assert b'Franz Ombico' in files['CREDITS.md']
        for name in ['a.zip', 'b.zip']:
            write(assemble(key), Path(tmp) / name)
        assert (Path(tmp) / 'a.zip').read_bytes() == (Path(tmp) / 'b.zip').read_bytes()
        with zipfile.ZipFile(Path(tmp) / 'a.zip') as z:
            assert z.testzip() is None
            for row in z.read('SHA256SUMS').decode().splitlines():
                expected, name = row.split('  ', 1)
                assert digest(z.read(name)) == expected
        archives.append(files)
    for name in ['core/appliance.mjs', 'core/appliance.mjs.credit.json']:
        assert archives[0][name] == archives[1][name]
    assert 'yard-01.mjs' not in archives[0] and 'jobs.json' not in archives[1]
print('Both exports are repeatable and share the same appliance source and credit record.')
