from PIL import Image
import json,io,base64
from pathlib import Path
from html import escape
def image(path):
 im=Image.open(path).convert('RGB')
 assert im.size==(1440,900)
 b=io.BytesIO();im.save(b,'WEBP',quality=94,method=4)
 return 'data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()
def read(p):return escape(Path(p).read_text().strip())
dirs=['salt','reed','pine']
paths=['ref/'+pre+i+'.png' for pre in ('','old') for i in 'ABC']+[d+'/art.png' for d in dirs]+['ref/base.png']
D=dict(pics=list(map(image,paths)),brief=[read(d+'/principle.txt') for d in dirs],why=[read(d+'/intent.txt') for d in dirs],old=[read('ref/'+i+'.txt') for i in 'ABC'],notes=Path('notes.html').read_text())
Path('Art-Direction-02.html').write_text(Path('viewer.html').read_text().replace('__PAYLOAD__',json.dumps(D).replace('</script>',r'<\/script>')))
