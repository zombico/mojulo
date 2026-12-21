import json,sys,base64
from pathlib import Path
root=Path(__file__).resolve().parent
data=json.loads(Path('details.json').read_text())
if len(sys.argv)>1:
    f=Path(sys.argv[1])
    if f.suffix=='.html':
        d=json.JSONDecoder().raw_decode(f.read_text().split('const data=')[1])[0]
        data['image']=d['images'][d['moments'][0]['img']]
    else:data['image']='data:image/webp;base64,'+base64.b64encode(f.read_bytes()).decode()
Path('Bellwater-Persistence.html').write_text((root/'viewer.html').read_text().replace('/*DATA*/',json.dumps(data,separators=(',',':')).replace('</','<\\/')))
