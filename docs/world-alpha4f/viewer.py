from render import root,src,Image,json
import io,base64
from pathlib import Path
rows=json.loads((root/'trace.json').read_text())
results=json.loads((root/'results.json').read_text())
pool={}
for row in rows:
    for k in row['keys']:
        if k in pool:continue
        buf=io.BytesIO()
        with Image.open(root/(k+'.webp')) as im:im.save(buf,format='WEBP',quality=93,method=3)
        pool[k]='data:image/webp;base64,'+base64.b64encode(buf.getvalue()).decode()
    del row['rgb']
config=dict(pool=pool,rows=rows,results=results,review=json.loads((src/'review.json').read_text()))
Path('Bellwater-Wake.html').write_text((src/'viewer.html').read_text().replace('/*DATA*/',json.dumps(config).replace('</','<\\/')))
