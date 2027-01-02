import os
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.environ.get('CHROMIUM'),args=['--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':1140,'height':806})
 p.context.set_offline(True)
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto(Path('Lagoona-In-Bloom.html').resolve().as_uri())
 for w,h in [(1140,806),(390,844)]:
  p.set_viewport_size({'width':w,'height':h})
  for i in range(5):
   p.locator('nav button').nth(i).click()
   assert p.evaluate('''async()=>{for (const im of document.querySelectorAll('figure img')){await im.decode();if(im.naturalWidth!==816||im.naturalHeight!==484)return false}return document.documentElement.scrollWidth<=innerWidth}''')
  fig=p.locator('figure')
  f=fig.bounding_box()
  p.mouse.move(f['x']+f['width']*.6,f['y']+50);p.mouse.down();p.mouse.move(f['x']+f['width']*.28,f['y']+40);p.mouse.up()
  assert abs(int(fig.get_attribute('aria-valuenow'))-28)<=1
  p.keyboard.press('End');assert fig.get_attribute('aria-valuenow')=='100'
  for j,n in enumerate(['100','50','0']):
   p.locator('.modes button').nth(j).click();assert fig.get_attribute('aria-valuenow')==n
  p.locator('.modes button').nth(1).click()
 assert not errors,errors
 print('Matched frames at 816 x 484. Five views, comparison modes, pointer drag, keyboard and narrow layout passed.')
 b.close()
