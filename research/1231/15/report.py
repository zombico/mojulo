"""Build a single offline view from verified PNGs. No generated imagery."""
import json,sys,base64
from pathlib import Path
root=Path(sys.argv[1])
def read(name):return json.loads((root/name).read_text())
def photo(path):return 'data:image/png;base64,'+base64.b64encode((root/path).read_bytes()).decode()
proof=read('results.json')
trace=read('auto/trace.json')
frames=[]
for k in ['initial','motion','eyes','lamp1','lamp2','lamp0']:
    for row in trace[k]:
        assert row['sha']==proof['variants']['reference']['hashes'][len(frames)]
        frames.append(dict(photo=photo('auto/'+row['file']),sha=row['sha'],on=row['on'],group=k))
for i,row in enumerate(proof['views']['overflow'][1]):
    assert row['diff']==0
    frames.append(dict(photo=photo('static/overflow-auto'+str(i)+'.png'),sha=row['sha'],on=row['slots'],group='overflow'))
early=read('reference/trace.json')['motion'][9]
assert early['t']==trace['motion'][5]['t']
skipped=dict(photo=photo('reference/'+early['file']),sha=early['sha'],changed=proof['intermediateVsPrevious'][-1][0])
template=Path(__file__).with_name('viewer.html').read_text()
Path(sys.argv[2]).write_text(template.replace('/*DATA*/',json.dumps(dict(frames=frames,skipped=skipped,price=proof['price']))))
