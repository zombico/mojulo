import os,sys,base64,json
from pathlib import Path as P
from playwright.sync_api import sync_playwright
def create():
 ns={}
 exec(P('build.py').read_text().split("art=data(")[0],ns)
 modules={k:ns['modules'][k] for k in ('three','three-core','reed','flint','oldreed','oldflint')}
 src='<canvas></canvas><script type=importmap>'+json.dumps({'imports':modules})+'</script><script type=module>'+P('studio.mjs').read_text()+'</script>'
 P('local-studio.html').write_text(src)
def run(job):
 create()
 with sync_playwright() as pw:
  for attempt in range(18):
   b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/tmp/chromium'),args=['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage','--single-process','--in-process-gpu','--no-zygote','--disable-gpu-compositing'])
   errors=[]
   try:
    p=b.new_page()
    p.on('console',lambda m:errors.append(m.text[:600]) if m.type=='error' else None)
    p.on('pageerror',lambda e:errors.append(str(e)[:350]))
    p.goto(P('local-studio.html').resolve().as_uri())
    if errors:raise RuntimeError(errors)
    job(p)
    if errors:raise RuntimeError(errors)
    return
   except Exception as e:
    print(str(e)[:200],errors,flush=True)
    if errors or not any(s in str(e).lower() for s in ['crash','closed','aborted']):raise
   finally:b.close()
 raise RuntimeError('browser did not finish')
def capture(p):
 P('frames').mkdir(exist_ok=True)
 for j in range(168):
  f=P(f'frames/{j:03}.jpg')
  if f.exists():continue
  data=p.evaluate('i=>record(i)',j)
  f.write_bytes(base64.b64decode(data.split(',')[1]))
def measure(p):
 for i in [0,1]:
  f=P(['reed.json','flint.json'][i])
  if not f.exists():
   a=p.evaluate('i=>inspect(i)',i)
   print(a,flush=True)
   f.write_text(json.dumps(a,indent=2))
if __name__=='__main__':run(capture if 'movie' in sys.argv else measure)
