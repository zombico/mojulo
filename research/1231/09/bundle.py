"""Bundle the untouched three distribution ZIPs and the public examples."""
from pathlib import Path
import sys
import hashlib
from zipfile import ZipFile, ZipInfo

run, output = map(Path,sys.argv[1:])
media = run/'kit'
examples = {
    'Examples/Workshop.html':run/'trial/logs/7/page-6.html',
    'Examples/Workshop.json':run/'trial/logs/7/recipe-6.json',
    'Examples/Workshop-before.json':run/'trial/logs/7/recipe-4.json',
    'Examples/Chamber.html':run/'rooms/player.html',
    'Examples/Chamber.json':Path(__file__).resolve().parents[1]/'03/chamber.json',
}
guide = """# Explore the local examples

Open Workshop.html and Chamber.html in a modern browser. They are self-contained exports. The workshop supports orbit and walk controls. The chamber includes a lighting selector and turn controls. No installation is needed to view the examples.

The workshop uses the original stage export route. The smaller press and the warm colour on the walls were set explicitly. Bench and tool finishes remain similar. The room JSON files are the two actual exported manifests. They contain the original seed. Supply the contents as the manifest of create_sketch to edit a copy.

The chamber is a separate test of the installed world runtime with a prepared two-actor take. Chamber.json supplies only the seeded room. It does not contain the actors or their animation. Use the full exported chamber to try changing the lighting and advancing time.

See START-HERE.md for the private evaluation install. Keep saves in a new home. The bundled Linux dependencies do not install on a Mac. The inner installer's --registry option for macOS needs network access and has not been tested here.
"""
with ZipFile(output,'x') as z:
    for p in sorted(media.iterdir()):
        assert p.is_file() and p.name in ('START-HERE.md','SHA256SUMS') or (p.is_file() and p.suffix=='.zip')
        z.writestr(ZipInfo(p.name),p.read_bytes())
    z.writestr(ZipInfo('Examples/README.md'),guide.encode())
    for key, path in examples.items():
        blob=path.read_bytes()
        assert b'/workspace/scratch/' not in blob
        z.writestr(ZipInfo(key),blob,compress_type=8)
with ZipFile(output) as z:
    assert z.testzip() is None
    for line in z.read('SHA256SUMS').decode().splitlines():
        sha,name=line.split('  ')
        assert hashlib.sha256(z.read(name)).hexdigest()==sha
print(hashlib.file_digest(output.open('rb'),'sha256').hexdigest(),output.name)
