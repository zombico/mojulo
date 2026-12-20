import os
from playwright.sync_api import sync_playwright
from pathlib import Path
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/tmp/chromium'),args=['--no-sandbox'])
 p=b.new_page(viewport={'width':1350,'height':950});errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto(Path('Sky-S17.html').resolve().as_uri())
 for i,n in enumerate([6,9,12,15]):
  p.locator('nav button').nth(i).click()
  p.evaluate('document.querySelector("img").decode()')
  assert p.locator('#stat').inner_text()==str(n)+' / 20'
  if i==1:p.locator('input').fill('80')
  if i==2:
   p.locator('#toggle').click();p.locator('#toggle').click();p.get_by_text('Dimensions').click()
   p.screenshot(path='/tmp/c17.png')
  if i==3:
   for j in range(5):p.locator('#tools button').nth(j).click()
 assert not errors,errors
