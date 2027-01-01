"""Package only the artifacts returned by the adapter, with an index of views."""
from pathlib import Path
import hashlib
import json
import sys
from zipfile import ZipFile, ZIP_DEFLATED

here = Path(__file__).resolve().parent
study, destination = map(Path, sys.argv[1:])
visits = json.loads((here / 'results.json').read_text())['visits']
review = json.loads((here / 'review.json').read_text())
lines = [
    'Mojulo 1231 × 16  /  The Return of Craft II',
    '',
    'Extract the archive before opening a page. Each folder contains the exact',
    'browser file returned to that creator, its recipe where available, and any',
    'opening image returned during the visit. Page-only exports are unverified.',
    'WebGPU pages need compatible hardware and browser support. The river files',
    'are large. Do not infer working motion or finished art from a saved file.',
    'A later edit does not modify an earlier export.',
    '',
    'The JSON summaries include all ten visits, including failed attempts.',
    'No private homes, databases or pages recovered after timeouts are included.',
    '',
]
with ZipFile(destination, 'w', compression=ZIP_DEFLATED, compresslevel=5) as archive:
    for filename in ('results.json', 'review.json'):
        archive.write(here / filename, filename)
    for n, v in visits.items():
        lines.append(f"{int(n):02}  {v['brief']}  /  {v['surface']}")
        lines.append(review[n]['verdict'])
        for i, c in enumerate(v['calls'], 1):
            if not c.get('page'):
                continue
            folder = f"{int(n):02}-{v['brief']}/call-{i}-{c['format']}"
            lines.append('  ' + folder + ('  /  image returned' if c['observed'] else '  /  page only'))
            for key, stem, ext in (('page','page','html'), ('image','frame','png'), ('recipe','recipe','json')):
                if key in c:
                    blob = (study / 'logs' / n / f'{stem}-{i}.{ext}').read_bytes()
                    assert hashlib.sha256(blob).hexdigest() == c[key]
                    assert b'/workspace/scratch/' not in blob
                    archive.writestr(f'{folder}/{stem}.{ext}', blob)
        lines.append('')
    archive.writestr('README.txt', '\n'.join(lines))
with ZipFile(destination) as archive:
    assert archive.testzip() is None
    print('Packaged', len(archive.namelist()), 'files')
