from PIL import Image
import json,io,base64
from pathlib import Path
def image(path):
 im=Image.open(path).convert('RGB')
 assert im.size==(1440,900)
 b=io.BytesIO();im.save(b,'WEBP',quality=95,method=4)
 return 'data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()
paths=[x+'/art.png' for x in 'ABC']+['next/art'+x+'.png' for x in '231']+['bridge/base.png','hill/base.png']
s=Path('template.html').read_text()
for k,v in [('IMAGES',list(map(image,paths))),('BIBLES',[Path(x+'/bible.txt').read_text().strip() for x in 'ABC']),('READINGS',json.load(open('readings.json')))]:
 s=s.replace('@@'+k+'@@',json.dumps(v))
Path('Art-Direction-01.html').write_text(s)
