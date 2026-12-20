from pathlib import Path
from playwright.sync_api import sync_playwright
import os
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/tmp/chromium'),args=['--no-sandbox','--use-gl=angle','--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader','--use-vulkan=swiftshader','--enable-features=Vulkan','--disable-vulkan-surface'])
 from pathlib import Path
 import sys
 root=Path('final').resolve()
 p=b.new_page(viewport={'width':1152,'height':648},offline=True)
 p.on('pageerror',lambda e:print('ERROR',str(e)[:400],flush=True))
 p.on('console',lambda m:print(m.text[:250],flush=True) if m.type=='error' else None)
 p.add_init_script("""const make=GPUDevice.prototype.createShaderModule;GPUDevice.prototype.createShaderModule=function(d){const m=make.call(this,d);m.getCompilationInfo().then(i=>i.messages.forEach(x=>console.error(x.lineNum,x.message)));return m}""")
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto((root/'Earth-D13.html').as_uri())
 for width in [375,1280]:
  p.set_viewport_size({'width':width,'height':850})
  for t in range(7):
   p.select_option('#test',index=t)
   for i in ([2] if t==4 else [0] if t>=3 else range(3)):
    p.select_option('#scene',index=i)
    p.evaluate('Promise.all([...document.images].map(i=>i.decode()))')
    for k,x in [('a','100'),('b','0')]:
     p.click('#'+k)
     assert p.input_value('input')==x
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
 print('comparison pass')
 p.set_viewport_size({'width':800,'height':520})
 p.goto((root/'Packing-House-D13.html').as_uri()+'?still&readback')
 p.wait_for_function('!!window.currentD',timeout=90000)
 p.evaluate('window.presented')
 for c in range(3):
  p.select_option('[aria-label="Experiment"]',index=c)
  p.locator('[aria-label="Step"]').fill('5')
  assert p.evaluate('window.probeD()')[0]==[3,1,2][c]
 for layer in [0,5,6]:
  p.select_option('[aria-label="Layer"]',index=layer)
  p.click('#d8 button')
  assert p.evaluate('window.probeD()')[0]==2
 assert not errors and not p.evaluate('window.__stats.gpuError'),errors
 print('viewer pass')
