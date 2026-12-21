"""Build an offline light study from the same town image supplied to the director."""
import base64, json, sys
from pathlib import Path
from performance import run, here, direction

data = dict(run(), director=direction, places=json.loads((here/'directory.json').read_text()))
page = (here/'viewer.html').read_text().replace('TOWN_IMAGE',base64.b64encode(Path(sys.argv[1]).read_bytes()).decode())
Path('First-Light.html').write_text(page.replace('/*DATA*/',json.dumps(data).replace('<','\\u003c')))
