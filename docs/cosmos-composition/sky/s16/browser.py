from pathlib import Path
from playwright.sync_api import sync_playwright
import os
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/tmp/chromium'),args=['--no-sandbox'])
 p=b.new_page(viewport={'width':1120,'height':960})
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto(Path('Sky-S16.html').resolve().as_uri())
 p.screenshot(path='/tmp/sky16.png')
 for i in range(4):
  p.locator('nav button').nth(i).click()
  assert p.locator('article b').last.inner_text().endswith(('0' if i==2 else '3')+' mm')
  p.locator('svg').last.click(position={'x':165,'y':165})
  assert p.locator('#uv').inner_text().find('0.550')<0
  p.locator('#reset').click()
 assert not errors,errors
