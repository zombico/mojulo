from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=__import__('os').environ.get('CHROMIUM'),args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 p=b.new_page(viewport={'width':1550,'height':880});p.on('pageerror',lambda e:print(e,flush=True));p.on('console',lambda m:print(m.text[:180],flush=True))
 p.goto(Path('Sky-S07.html').resolve().as_uri())
 for i,s in enumerate(['','preset(1)','preset(2)','preset(4)','preset(5);mode=1','preset(0);choose(1);mode=0','choose(2)','choose(0);layer=0;mode=6','mode=0;layer=0;preset(6)','preset(7)']):
  assert p.evaluate('()=>{'+s+';draw();return gl.getError()}')==0
  if not i:p.screenshot(path='full.png')
  p.locator('#stage').screenshot(path=str(i)+'.png')
 if p.evaluate('!!painting'):
  p.locator('#sources button').click()
  assert p.locator('#sheet').evaluate('e=>e.naturalWidth')>0
  p.locator('#board button').click()
 p.locator('#layer').select_option(index=0)
 p.locator('#play').click()
 p.wait_for_timeout(500)
 assert p.evaluate('station')>0
 print('verified')
