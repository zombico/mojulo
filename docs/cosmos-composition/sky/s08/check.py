from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=__import__('os').environ.get('CHROMIUM'),args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 p=b.new_page(viewport={'width':1550,'height':880});p.on('pageerror',lambda e:print(e,flush=True));p.on('console',lambda m:print(m.text[:180],flush=True))
 p.goto(Path('Sky-S08.html').resolve().as_uri())
 for i,cmd in enumerate(['','preset(1)','preset(2)','preset(3);station=.2','station=.7','preset(4)','preset(0);choose(2)','choose(0);mode=6']):
  assert p.evaluate('()=>{'+cmd+';draw();return gl.getError()}')==0
  p.locator('#stage').screenshot(path=str(i)+'.png')
 p.evaluate("()=>{mode=0;choose(0);preset(0);draw()}")
 for i in range(5):
  p.locator("#layer").select_option(index=i)
  assert p.evaluate("()=>{draw();return gl.getError()}")==0
 p.locator("#play").click()
 p.wait_for_timeout(550)
 assert p.evaluate("station>0")
 p.keyboard.press("f")
 assert p.evaluate("layout===1")
 print('verified')
