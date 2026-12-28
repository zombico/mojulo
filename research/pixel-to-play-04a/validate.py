import os,sys,json,base64
from pathlib import Path as P
from playwright.sync_api import sync_playwright
movie='movie' in sys.argv
folder=P('movie' if movie else 'stills');folder.mkdir(exist_ok=True)
if movie:work=[(i,'movie',j) for j in range(90) for i in (0,1)]
else:work=[(i,k,0) for k in ['front','stance','side','back','portrait','hand'] for i in (0,1)]+[(-1,'empty',0)]
def file(i,k,j):return folder/(('reed','flint','shrine')[i]+('-'+str(j).zfill(3)+'.jpg' if movie else '-'+k+'.png'))
with sync_playwright() as pw:
 for attempt in range(12):
  left=[a for a in work if not file(*a).exists()]
  if not left:break
  b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/tmp/chromium'),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage','--single-process','--in-process-gpu','--no-zygote','--disable-gpu-compositing'])
  errors=[]
  try:
   p=b.new_page(viewport={'width':1200,'height':780})
   p.on('console',lambda m:errors.append(m.text[:500]) if m.type=='error' else None)
   p.on('pageerror',lambda e:errors.append(str(e)[:320]))
   p.add_init_script('window.requestAnimationFrame=f=>{window.once=f;return 0}')
   p.goto(P('Kurotani-04A.html').resolve().as_uri())
   if errors:raise RuntimeError(errors)
   p.evaluate(P('check.js').read_text())
   if not movie:P('audit.json').write_text(json.dumps(p.evaluate('audit()'),indent=2))
   for i,k,j in left[:6]:
    result=p.evaluate('a=>snap(...a)',[i,k,j])
    if errors:raise RuntimeError(errors)
    f=file(i,k,j);f.write_bytes(base64.b64decode(result['data'].split(',')[1]))
    if not movie:print(f,result['m'],flush=True)
  except Exception as e:
   print(str(e)[:620],flush=True)
   if errors:raise
  finally:b.close()
 assert all(file(*a).exists() for a in work)
