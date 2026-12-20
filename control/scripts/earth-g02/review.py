import json,io,base64
from pathlib import Path
from PIL import Image
def read(n):return json.loads(Path('records/'+n+'.json').read_text())
def photo(j):
 f=io.BytesIO()
 im=Image.open('replay/WebGPU-flood'+str(j)+'.png').convert('RGB')
 im.thumbnail((1024,600));im.save(f,format='JPEG',quality=92)
 return 'data:image/jpeg;base64,'+base64.b64encode(f.getvalue()).decode()
s=read('summary');face=read('face')
def pack(arr):return [[i,round(x*1000,6)] for i,x in enumerate(arr) if x>1e-10]
data={'pics':[photo(0),photo(2)],'left':s['left'],'right':s['right'],'pos':[a['p'] for a in face],'trials':{},'frames':[]}
for name,t in s['trials'].items():
 if name=='fine':continue
 d=read(name)
 data['trials'][name]={**t['result'],'loss':pack(d['loss']),'bed':pack(d['deposit'])}
for row,f in zip(s['trials']['flood']['trace'],read('snap')['frames']):
 data['frames'].append({**row,'stage':f['stage'],'speed':f['speed'],'loss':pack(f['loss']),'bed':pack(f['deposit'])})
Path('River-Study.html').write_text(Path('study.template').read_text().replace('DATASET',json.dumps(data,separators=(',',':'))))
