from pathlib import Path
import base64,sys
from playwright.sync_api import sync_playwright
def launch(p):
 return p.chromium.launch(executable_path='/tmp/chromium' if Path('/tmp/chromium').exists() else None,args=['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-gpu-watchdog','--js-flags=--expose-gc'])
def load(b,w,h):
 p=b.new_page(viewport=dict(width=w,height=h))
 p.add_init_script("requestAnimationFrame=f=>{window.later=f}")
 p.on('pageerror',lambda e:print('ERR',e,flush=True))
 p.goto(Path('Threshold.html').resolve().as_uri())
 return p
def snap(p,f,js):
 d=p.evaluate('()=>{'+js+';draw();return $("c").toDataURL("image/jpeg",.97)}')
 Path(f+'.jpg').write_bytes(base64.b64decode(d.split(',')[1]))
 print(f,flush=True)
if __name__=='__main__':
 with sync_playwright() as a:
  b=launch(a);p=load(b,int(sys.argv[1]),int(int(sys.argv[1])*.577))
  for t in sys.argv[2:]:snap(p,'show'+t,'window.gc?.();swap('+t+')')
  b.close()
