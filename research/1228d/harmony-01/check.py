"""Check the art switch against an active Visit in both drawing backends."""
from pathlib import Path
import os,sys
from playwright.sync_api import sync_playwright
def run(browser,page,backend):
 p=browser.new_page(viewport={'width':800,'height':450},offline=True)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)[:190]))
 p.on('console',lambda m:errors.append(m.text[:260]) if m.type=='error' else None)
 # Explicit redraws only, so an advancing mission cannot mask an art side effect.
 p.add_init_script('window.requestAnimationFrame=()=>0')
 p.goto(page.as_uri()+'?verify&'+backend)
 p.wait_for_function("window.ready||document.querySelector('#loading').textContent.includes('Unable')",polling=100,timeout=60000)
 assert not errors,errors
 def click(id):p.evaluate("id=>document.getElementById(id).click()",id)
 def press(key):
  p.keyboard.press(key)
  if backend=='webgpu':p.evaluate('flightGPU.done()')
  p.evaluate('window.gc?.()')
 def text(id):return p.locator('#'+id).inner_text()
 assert text('art').lower().startswith('harmony')
 print(backend,p.evaluate("flightGPU.backend"),flush=True)
 assert (p.evaluate("flightGPU.backend")=='WebGPU')==(backend=='webgpu')
 click('compare')
 for name in ['Iron Rose','Mast','Anchor']:
  assert name.upper() in text('shotName').upper(),text('shotName')
  for label in ['Original','Iron Rose','Harmony']:
   press('h')
   assert label.upper() in text('art').upper()
  click('shotAfter')
 click('pilotLight')
 assert p.evaluate('probe.mode()')=='play'
 p.evaluate("()=>{for(let i=0;i<45;i++)probe.update(1/60,{x:0,z:-1,boost:false,fire:false})}")
 snap=p.evaluate('MojuloVisit.snapshot()')
 for key in ['h','h','h','v','h','h','h']:
  press(key)
  assert p.evaluate('MojuloVisit.snapshot()')==snap
 if backend=='webgpu':
  p.evaluate('flightGPU.done()')
  assert not p.evaluate('flightGPU.report().faults')
 assert not errors,errors
 print('PASS three stations, chase and cockpit, stable Visit',flush=True)
 p.close()
flags=['--js-flags=--expose-gc --max-old-space-size=360','--disable-dev-shm-usage','--disable-accelerated-2d-canvas']
if os.getenv('USE_SWIFTSHADER'):
 flags+=['--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader',
         '--enable-features=Vulkan','--disable-vulkan-surface','--use-vulkan=swiftshader']
with sync_playwright() as pw:
 for backend in ['webgpu','gl']:
  b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=flags)
  run(b,Path(sys.argv[1]).resolve(),backend)
  b.close()
