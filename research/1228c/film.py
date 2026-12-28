"""Record matching performance phases in a WebGL2 browser. Run beside the built HTML."""
import os,base64,sys,time,math
from pathlib import Path
from playwright.sync_api import sync_playwright
def browser(p,w,h):
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
 t=b.new_page(viewport={'width':w,'height':h})
 errors=[]
 t.on('pageerror',lambda e:errors.append(str(e)))
 t.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
 t.goto(Path(sys.argv[1]).resolve().as_uri()+'?capture')
 t.wait_for_function('!!window.show')
 return t,errors
def shot(i):
 u=i/12
 if i<30:return ['idle',.55+u,-21+10*u,0,.07+u*.044,0]
 if i<60:return ['turn',(i-30)/12,9-(i-30)*.8,-2,.84,0]
 if i<96:return ['crosswind',(i-60)/12,-42+(i-60)*3.65,3,.12,1]
 if i<126:return ['bow',(i-96)/12,40-(i-96)*.83,2,.31,0]
 return ['wave',(i-126)/12,-10+(i-126)*.36,-1,.76+(i-126)*.002,0]
if __name__=='__main__':
 with sync_playwright() as p:
  t,e=browser(p,1024,576)
  folder=Path('frames')
  folder.mkdir(exist_ok=True)
  start=time.time()
  for i in range(157):
   k=dict(zip(['clip','time','angle','tilt','zoom','light'],shot(i)))
   for mode in (['live','source'] if i<60 else ['live']):
    path=folder/('%s%03d.jpg'%(mode,i))
    if path.exists():continue
    data=t.evaluate("""k=>{show(k);return document.querySelector('#stage canvas').toDataURL('image/jpeg',.96).split(',')[1]}""",dict(k,mode=mode))
    assert not e,e
    path.write_bytes(base64.b64decode(data))
   if i%10==0:print(i,time.time()-start,flush=True)
