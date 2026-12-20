from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=__import__('os').environ.get('CHROMIUM'),args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 p=b.new_page(viewport={'width':1550,'height':880});p.on('pageerror',lambda e:print(e,flush=True));p.on('console',lambda m:print(m.text[:180],flush=True))
 p.goto(Path('Sky-S07.html').resolve().as_uri())
 for i in [0,1,2,4,5,8]:
  p.evaluate('()=>{choose(3);layer=0;preset('+str(i)+');draw()}')
  before=p.locator('#stage').screenshot()
  p.keyboard.press('f')
  p.evaluate('draw()')
  frozen=p.locator('#stage').screenshot()
  print('camera',i,'same',before==frozen,flush=True)
  assert before==frozen
  p.keyboard.press('f')
  p.evaluate('draw()')
  assert p.evaluate('gl.getError()===0&&layer===0&&layout===5')
 print('verified')
