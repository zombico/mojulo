import json,shutil
from pathlib import Path
from urllib.parse import unquote,urlparse
def summarize(folder,out):
 used={}
 for f in folder.glob('coverage-*.json'):
  for script in json.loads(f.read_text())['result']:
   url=unquote(urlparse(script['url']).path)
   if '/@mojulo/world-runtime/' in url: p='runtime/'+url.split('/@mojulo/world-runtime/')[-1]
   elif '/node_modules/mojulo/' in url: p='core/'+url.split('/node_modules/mojulo/')[-1]
   else:continue
   for v in script['functions']:
    name=v['functionName']; n=v['ranges'][0]['count']
    if n>0 and name:
     d=used.setdefault(p,{})
     d[name]=d.get(name,0)+n
 assert used, 'missing coverage'
 out.write_text(json.dumps(used,sort_keys=True))
 shutil.rmtree(folder)
