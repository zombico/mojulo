import os,sys,json,base64
from pathlib import Path as P
from playwright.sync_api import sync_playwright
movie='movie' in sys.argv
folder=P('movie' if movie else 'stills');folder.mkdir(exist_ok=True)
if movie:work=[(i,'movie',j) for j in range(90) for i in (0,1)]
else:work=[(i,k,0) for k in ['gaze','eyes','angle'] for i in (0,2,1)]+[(0,'blink',0)]
def file(i,k,j):return folder/(('lantern','moon','original','oldmoon','shrine')[i]+('-'+str(j).zfill(3)+'.jpg' if movie else '-'+k+'.png'))
with sync_playwright() as pw:
 for attempt in range(15):
  left=[a for a in work if not file(*a).exists()]
  if not left:break
  b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/tmp/chromium'),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage','--single-process','--in-process-gpu','--no-zygote','--disable-gpu-compositing'])
  errors=[]
  try:
   p=b.new_page(viewport={'width':1200,'height':780})
   p.on('console',lambda m:errors.append(m.text[:500]) if m.type=='error' else None)
   p.on('pageerror',lambda e:errors.append(str(e)[:320]))
   p.add_init_script('window.requestAnimationFrame=f=>{window.once=f;return 0}')
   p.goto(P('Kurotani-04E.html').resolve().as_uri())
   # The page uses top-level await for its modules. A load event can precede the renderer.
   p.wait_for_function("!!window.study || document.getElementById('boot').innerText.includes('WebGL 2 required')",polling=75,timeout=20000)
   if errors:raise RuntimeError(errors)
   if not p.evaluate('!!window.study'):raise RuntimeError(p.locator('#boot').inner_text())
   p.evaluate(P('check.js').read_text())
   if not movie:P('audit.json').write_text(json.dumps(p.evaluate('audit()'),indent=2))
   for i,k,j in left[:4]:
    result=p.evaluate('a=>snap(...a)',[i,k,j])
    if errors:raise RuntimeError(errors)
    f=file(i,k,j);f.write_bytes(base64.b64decode(result['data'].split(',')[1]))
    if not movie:print(f,result['m'],flush=True)
  except Exception as e:
   print(str(e)[:620],flush=True)
   if errors:raise
  finally:b.close()
 assert all(file(*a).exists() for a in work)
