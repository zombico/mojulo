from trial import root,src,prev,Image,json,read
import io,base64
from pathlib import Path
rows=json.loads((root/'trace.json').read_text())
results=read(prev/'results.json')
trial=read(Path('trial.json'))
results['totals'].update({k:trial[k] for k in ('authored','union')})
pool={}
for row in rows:
    for k in row['keys']:
        if k in pool:continue
        buf=io.BytesIO()
        with Image.open(root/(k+'.webp')) as im:im.save(buf,format='WEBP',quality=93,method=3)
        pool[k]='data:image/webp;base64,'+base64.b64encode(buf.getvalue()).decode()
    del row['rgb']
config=dict(recovery=read(Path('recovery.json')),pool=pool,rows=rows,results=results,review=read(prev/'review.json'),trial=trial,assessment=read(Path('assessment.json')))
Path('Bellwater-Watch.html').write_text((src/'viewer.html').read_text().replace('/*DATA*/',json.dumps(config).replace('</','<\\/')))
