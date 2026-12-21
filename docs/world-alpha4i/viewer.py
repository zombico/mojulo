"""Create an offline map with interactive ranking and comparison."""
from experiment import main,src,json
import sys
from pathlib import Path
d=main()
raw=json.JSONDecoder().raw_decode(Path(sys.argv[1]).read_text().split('const data=')[1])[0]
if 'rows' in raw:
    keys={str(r['t']):r['keys'] for r in raw['rows']}
else:keys=raw['frames']
timeline=json.loads((src.parent/'world-alpha4h/timeline.json').read_text())
for e,r in zip(d['events'],timeline):e['image']=keys[str(r[0])][8]
d['pool']={e['image']:raw['pool'][e['image']] for e in d['events']}
d['history'].pop('abstain')
for m,history in d['history'].items():
    if m!='reach':
        for tick in history:tick.pop('read')
Path('Bellwater-Council.html').write_text((src/'viewer.html').read_text().replace('/*DATA*/',json.dumps(d,separators=(',',':')).replace('</','<\\/')))
