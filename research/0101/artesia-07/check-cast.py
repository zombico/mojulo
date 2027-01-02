"""Offline checks of all three people using the shipping WebGL canvas."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import os,sys
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.environ['CHROMIUM'],args=['--disable-accelerated-2d-canvas','--disable-gpu-compositing','--disable-extensions','--disable-site-isolation-trials','--renderer-process-limit=1','--no-zygote','--disable-background-networking','--disable-extensions','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage','--js-flags=--optimize-for-size','--disable-gpu-shader-disk-cache'])
 p=b.new_page(viewport={'width':960,'height':540},device_scale_factor=.69)
 p.context.set_offline(True);p.set_default_timeout(150000)
 errors=[]
 p.on('pageerror',lambda e:(errors.append(str(e)[:270]),print(str(e)[:270],flush=True)))
 p.on('console',lambda e:errors.append(e.text[:400]) if e.type=='error' else None)
 p.add_init_script("const raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=cb=>{if(cb.name==='loop'){window.live=cb;return 0}return raf(cb)}")
 p.goto(Path('Artesia-09H.html').resolve().as_uri())
 p.wait_for_function('!!window.crossing && !!window.live')
 import base64
 def click(name):p.locator('#'+name).click()
 def render(name,k,t,yaw,kind='idle',detail=True):
  data=p.evaluate("""([k,t,yaw,kind,detail])=>{
    crossing.studio.film(k,t,yaw,kind,detail)
    return document.getElementById('view').toDataURL('image/jpeg',.97).split(',')[1]
  }""",[k,t,yaw,kind,detail])
  assert len(data)>5000 and not errors,errors
  if '--frames' in sys.argv:Path(name+'.jpg').write_bytes(base64.b64decode(data))
  print(name,flush=True)
 state=p.evaluate('JSON.stringify(crossing.state)')
 click('dress7')
 render('Artesia',0,1.05,-.51)
 render('Wayfinder',0,1.51,.24,'idle',False)
 click('iron8')
 render('Knight',1,1.47,.4)
 render('Salute',1,1.66,-.5,'salute',False)
 render('Run',0,.78,-.92,'run',False)
 render('Cape',0,.82,2.62,'run',False)
 click('ferry8')
 assert p.locator('#name8').inner_text()=='Carys'
 render('Carys',0,1.09,-.71)
 render('Ferry',0,1.06,.37,'salute',False)
 click('ship8')
 assert p.locator('#name8').inner_text()=='Morwen'
 render('Morwen',0,1.19,.32)
 render('Shipwright',0,1.26,-.26,'idle',False)
 render('Hammer',0,1.66,-1.17,'salute',False)
 click('hero8')
 assert p.evaluate('crossing.studio.outfit===0')
 click('coast8')
 assert p.evaluate('JSON.stringify(crossing.state)')==state
 assert not errors,errors
 print('Cast returned to the same crossing state.')
 b.close()
