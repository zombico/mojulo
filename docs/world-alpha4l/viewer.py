from score import *
data=dict(places=directory(),ids=ids,patch=json.loads(read('patch.json')),replies=read('replies.txt'),
          tree=json.loads(Path('tree.json').read_text()),results=json.loads(Path('results.json').read_text()),
          rows=json.loads(Path('detailsL.json').read_text()))
Path('Bellwater-Inheritance.html').write_text(read('viewer.html').replace('/*DATA*/',json.dumps(data,separators=(',',':')).replace('</','<\\/')))
