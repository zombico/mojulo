from playwright.sync_api import sync_playwright
from pathlib import Path
import os
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/tmp/chromium'),args=['--no-sandbox'])
 p=b.new_page(offline=True,viewport={'width':1230,'height':850})
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto(Path('Gorge-Study.html').resolve().as_uri())
 p.evaluate('Promise.all([...document.images].map(x=>x.decode()))')
 p.screenshot(path='Gorge-Study.png',full_page=True)
 for i in range(5):
  p.locator('#trials button').nth(i).click()
  for j in [1,0]:
   p.locator('#cameras button').nth(j).click()
   p.evaluate('Promise.all([...document.images].map(x=>x.decode()))')
   assert p.evaluate("document.images[0].naturalWidth")==1672
   p.locator('#flip').click()
   p.locator('#field').click()
   p.evaluate('document.images[0].decode()')
   assert not p.locator('#base').is_visible()
   p.locator('#field').click()
  for j in range(6):
   p.locator('select').select_option(index=j)
   p.locator('canvas').hover()
   assert 'loss' in p.locator('output').inner_text()
 p.set_viewport_size({'width':375,'height':780})
 assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
 assert not errors,errors
 print('PASS')
