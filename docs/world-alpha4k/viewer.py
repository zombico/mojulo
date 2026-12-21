from worlds import *
import base64,json
runs=json.loads(Path('runs.json').read_text())
pic=Path(sys.argv[1])
if pic.suffix=='.html':
    d=json.JSONDecoder().raw_decode(pic.read_text().split('const data=')[1])[0]
    image=d['images'][d['moments'][0]['img']]
else:image='data:image/webp;base64,'+base64.b64encode(pic.read_bytes()).decode()
data=dict(runs=runs,places=directory(),image=image,worlds=worlds)
Path('Bellwater-Revision.html').write_text((root/'viewer.html').read_text().replace('/*DATA*/',json.dumps(data,separators=(',',':')).replace('</','<\\/')))
