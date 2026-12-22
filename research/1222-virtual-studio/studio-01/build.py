from pathlib import Path
from PIL import Image
import base64,json,io
images={}
for p in Path('plates').glob('*.png'):
 b=io.BytesIO();Image.open(p).save(b,'WEBP',quality=93)
 images[p.stem]='data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()
Path('Studio-Bible-01.html').write_text(Path('page').read_text().replace('__CODE__',Path('studio.mjs').read_text().replace('export ','')).replace('__PICS__',json.dumps(images)))
