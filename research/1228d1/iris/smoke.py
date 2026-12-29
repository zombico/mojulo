from playwright.sync_api import sync_playwright
import base64
from pathlib import Path
with sync_playwright() as p:
 b=p.chromium.launch(executable_path="/tmp/chromium",args=["--js-flags=--max-old-space-size=100 --max-semi-space-size=2 --optimize-for-size","--num-raster-threads=1","--disable-gpu-compositing","--disable-dev-shm-usage","--no-sandbox","--single-process","--no-zygote","--in-process-gpu","--enable-unsafe-swiftshader","--use-angle=swiftshader"])
 t=b.new_page(viewport={'width':1120,'height':788})
 e=[]
 t.on('pageerror',lambda x:print(str(x)[:450],flush=True) or e.append(1))
 t.on('console',lambda m:print(m.text[:560],flush=True) or e.append(1) if m.type=='error' else None)
 t.goto(Path('Iris-Vesper-18B.html').resolve().as_uri())
 t.wait_for_function('!!window.frameReady',timeout=25000)
 t.screenshot(path='intro.png')
 def step(cmd):
  t.evaluate('()=>{window.frameReady=false;'+cmd+'}')
  t.wait_for_function('!!window.frameReady',timeout=15000)
  print(t.locator('#note').inner_text(),t.evaluate('window.results16.map(k=>k.face.open)'),flush=True)
 step("document.getElementById('mode').value='portrait';document.getElementById('mode').dispatchEvent(new Event('change'));document.querySelector('[data-f=\"100\"]').click()")
 t.screenshot(path='recover.png')
 step("document.querySelector('[data-t=\"control\"]').click();document.querySelector('[data-f=\"77\"]').click()")
 step("document.getElementById('play').click()")
 step("document.getElementById('play').click()")
 t.set_viewport_size({'width':390,'height':844})
 step("const s=document.getElementById('side');s.value='new';s.dispatchEvent(new Event('change'));document.querySelector('[data-f=\"81\"]')?.click()")
 t.screenshot(path='mobile.png')
 assert not e
