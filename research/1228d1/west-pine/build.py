from PIL import Image
from io import BytesIO
def encode(f):
 out=BytesIO();Image.open(f).save(out,format="WEBP",quality=90,method=3);return out.getvalue()
import base64,json
from pathlib import Path
frames=[['data:image/webp;base64,'+base64.b64encode(encode(v+str(k)+'.ppm')).decode() for k in [16,17,20,19]] for v in [line.split()[-1] for line in Path('shots').read_text().splitlines()]]
Path('Built-to-Be-Used.html').write_text(Path('compare.html').read_text().replace('__IMAGES__',json.dumps(frames)).replace('__REPORT__',Path('observed.json').read_text()))
