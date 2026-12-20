import os
from playwright.sync_api import sync_playwright
from pathlib import Path
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/tmp/chromium'),args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 p=b.new_page(viewport={'width':1200,'height':800})
 p.on('pageerror',lambda e:print(str(e)[:170],flush=True))
 p.goto(Path('Sky-S09.html').resolve().as_uri())
 print(p.locator('table').inner_text(),flush=True)
 p.get_by_text('Show landmark overlay').click(timeout=4000)
 assert p.locator('svg').count()==4
 p.screenshot(path='/tmp/report.png')
 for i in range(1,5):
  p.locator('#tabs button').nth(i).click()
  p.get_by_text('Fitted sculpt',exact=True).click()
  assert p.locator('#main img').first.evaluate('e=>e.naturalWidth')==1600
  p.get_by_text('Walk in 3D',exact=True).click()
  f=p.frame_locator('iframe')
  f.locator('#play').click(timeout=15000)
  print(i,f.locator('#status').inner_text(),flush=True)
