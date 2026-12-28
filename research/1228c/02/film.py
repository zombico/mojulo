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
 if i<72:
  t=i/12
  return dict(time=t,clip='idle',angle=18*math.cos(t*.63),tilt=-2,zoom=.945,light=0,expression='scene',az=-65)
 if i<108:
  u=(i-72)/35
  return dict(time=4.37,clip='idle',angle=16,tilt=-2,zoom=1.025,light=0,expression='warm',az=-95*math.cos(math.pi*u))
 if i<144:
  u=(i-108)/36
  return dict(time=u*3,clip='crosswind',angle=78*math.cos(math.pi*u*.68),tilt=-2,zoom=.72,light=1,expression='gaze',az=69)
 return dict(time=(i-144)/12,clip='wave',angle=6,tilt=-2,zoom=.74,light=0,expression='scene',az=-65)
if __name__=='__main__':
 with sync_playwright() as p:
  t,e=browser(p,1024,576)
  folder=Path('frames')
  folder.mkdir(exist_ok=True)
  start=time.time()
  for i in range(180):
   k=shot(i)
   for mode in (['live','source'] if i<72 else ['live']):
    path=folder/('%s%03d.jpg'%(mode,i))
    data=t.evaluate("""k=>{show(k);return document.querySelector('#stage canvas').toDataURL('image/jpeg',.96).split(',')[1]}""",dict(k,mode=mode))
    assert not e,e
    path.write_bytes(base64.b64decode(data))
   if i%10==0:print(i,time.time()-start,flush=True)
