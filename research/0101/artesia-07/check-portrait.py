"""Render the playable portrait from its actual game canvas and verify the return."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import os,sys
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.environ['CHROMIUM'],args=['--disable-accelerated-2d-canvas','--disable-gpu-compositing','--disable-extensions','--disable-site-isolation-trials','--renderer-process-limit=1','--no-zygote','--disable-background-networking','--disable-extensions','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage','--js-flags=--optimize-for-size','--disable-gpu-shader-disk-cache'])
 p=b.new_page(viewport={'width':960,'height':540},device_scale_factor=1)
 p.context.set_offline(True);p.set_default_timeout(150000)
 errors=[]
 p.on('pageerror',lambda e:(errors.append(str(e)[:270]),print(str(e)[:270],flush=True)))
 p.on('console',lambda e:errors.append(e.text[:400]) if e.type=='error' else None)
 p.add_init_script("const raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=cb=>{if(cb.name==='loop'){window.live=cb;return 0}return raf(cb)}")
 p.goto(Path('Artesia-09H.html').resolve().as_uri())
 p.wait_for_function('!!window.crossing && !!window.live')
 import json,base64
 p.evaluate("""()=>{
  window.story=crossing.story
  window.stamp=()=>JSON.stringify([crossing.state,crossing.cursor,review.game.saveData(),{...localStorage}])
  window.frozen=stamp()
  window.view9=document.querySelector('#view')
  view9.addEventListener('webglcontextlost',()=>window.lost=true)
 }""")
 p.locator('#portrait9').click()
 def picture(t,name):
  data=p.evaluate("""t=>{story.advance(t);return view9.toDataURL('image/jpeg',.972).split(',')[1]}""",t)
  print(name,flush=True)
  if '--frames' in sys.argv:Path(name+'.jpg').write_bytes(base64.b64decode(data))
 picture(2.47,'Wings')
 p.keyboard.press('p')
 assert p.evaluate("story.paused&&story.shot.t===2.47")
 p.keyboard.press('Space')
 assert p.evaluate("story.shot.n===1")
 picture(5.67,'Tideborn')
 picture(7.48,'Tideborn-Eyes')
 picture(10.25,'Moorings')
 picture(12.43,'Storm-Reef')
 p.keyboard.press('Escape')
 assert p.evaluate("!story.shot&&!document.getElementById('intro7').hidden&&stamp()===frozen&&!window.lost")
 assert not errors,errors
 print('Portrait, pause, advance, skip, title return and both saves passed.')
 b.close()
