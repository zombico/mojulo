import os
from playwright.sync_api import sync_playwright
from pathlib import Path
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/tmp/chromium'),args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 p=b.new_page(viewport={'width':1400,'height':880})
 p.on('pageerror',lambda e:print(str(e)[:150]))
 p.on('console',lambda e:print(e.text[:160]) if e.type=='error' else None)
 p.goto(Path('Sky-S12.html').resolve().as_uri())
 p.wait_for_timeout(800)
 p.wait_for_timeout(150)
 p.screenshot(path='/tmp/home12.png')
 print(p.evaluate('app.state'))
 import json
 def get():return p.evaluate('JSON.stringify(app.physical)')
 intact=get()
 assert json.loads(intact)==json.loads(Path('Sky-S12-Intact.json').read_text())
 for k in ['#section','#tint','#over','#enter','#section']:
  p.locator(k).click()
  assert get()==intact,k
 p.locator('#edit').click()
 removed=get()
 assert json.loads(removed)==json.loads(Path('Sky-S12-Removed.json').read_text())
 p.evaluate('app.inspect("shelfGap")')
 p.wait_for_timeout(450)
 p.screenshot(path='/tmp/shelf12.png')
 p.locator('#section').click()
 assert get()==removed
 p.locator('#edit').click()
 assert get()==intact
 audit=p.evaluate(Path('audit.js').read_text())
 print(len(audit['cases']),audit['quay'])
 p.locator('#enter').click()
 p.keyboard.down('w')
 p.wait_for_function('app.state.z<77',timeout=30000)
 p.keyboard.up('w')
 print('crossed',p.evaluate('app.state'))
