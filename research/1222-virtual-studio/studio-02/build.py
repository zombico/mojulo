import json,base64,io,html
from PIL import Image
from pathlib import Path as P
data=json.loads(P('ledger.json').read_text())
pics={}
def put(k,path):
 if k in pics:return
 b=io.BytesIO();Image.open(path).save(b,'WEBP',quality=94);pics[k]='data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()
put('000','source.png')
for k,rounds in data.items():
 for row in rounds:
  for e in row['events']:
   e['image']=('s' if e['op']=='sample' else '')+e['code']
   put(e['image'],k+'/'+e['file'])
s=P('page').read_text().replace('PAYLOAD',json.dumps([data,pics]))
for x in ['review','successor']:s=s.replace('@@'+x,html.escape(P(x+'/reading.txt').read_text()))
P('Studio-Bible-02.html').write_text(s)
