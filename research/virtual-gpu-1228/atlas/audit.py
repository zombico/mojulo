import os
from pathlib import Path as P
from playwright.sync_api import sync_playwright
import base64,sys
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM','chromium'),args=['--no-zygote','--single-process','--disable-dev-shm-usage','--no-sandbox','--disable-gpu','--disable-software-rasterizer','--js-flags=--max-old-space-size=160','--allow-file-access-from-files'])
 t=b.new_page();t.on('pageerror',lambda e:print(str(e)[:280],flush=True));t.on('console',lambda m:print(m.text[:420]) if m.type=='error' else None);t.goto(P('../Atlas-Descent-01.html').resolve().as_uri()+'?test');t.wait_for_function('!!window.ready',timeout=25000)
 import json
 d=t.evaluate("""()=>{
 let report=[]
 const pixels=()=>c.getImageData(0,0,1280,720).data
 const changed=(a,b)=>{let n=0;for(let i=0;i<a.length;i+=4)if(a[i]!=b[i]||a[i+1]!=b[i+1]||a[i+2]!=b[i+2])n++;return n}
 for(let w of spans){
 let p=pAt(w)/pAt(.86),base=render(p,false,false,false),a=pixels()
 let felled=render(p,true,false,false),lost=changed(a,pixels())
 let trimmed=render(p,false,false,true),pruning=changed(a,pixels())
 render(p,false,false,false);let restore=changed(a,pixels())
 if(felled.stock!==2||base.stock!==3||trimmed.stock!==3||felled.active.length||trimmed.active.length||restore||!base.leafExists||felled.leafExists||trimmed.leafExists)throw Error('relationship test')
 if(w>=290&&pruning!==0||w<=19&&!pruning)throw Error('scale propagation')
 report.push({w,base,felled,trimmed,lost,pruning,restore})
 }
 return report}""")
 print([(v['w'],v['lost'],v['pruning'],v['restore']) for v in d])
 P('evidence.json').write_text(json.dumps(d,indent=2))
 for title in ['Atlas','Valley','Crossing','Grove','Maple','Fork','Leaf']:
  t.get_by_role('button',name=title,exact=True).click()
  assert t.evaluate('()=>render(pos).stage')==title
 t.click('#prune');assert not t.evaluate('()=>render(pos).leafExists')
 t.click('#cut');assert t.is_disabled('#prune')
 t.click('#cut');t.click('#prune');assert t.evaluate('()=>render(pos).leafExists')
 print('UI controls OK')
