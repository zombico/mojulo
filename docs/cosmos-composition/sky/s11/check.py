import os
from playwright.sync_api import sync_playwright
from pathlib import Path
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/tmp/chromium'),args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 p=b.new_page(viewport={'width':1400,'height':880})
 p.on('pageerror',lambda e:print(str(e)[:150]))
 p.on('console',lambda e:print(e.text[:160]) if e.type=='error' else None)
 p.goto(Path('Sky-S11.html').resolve().as_uri())
 p.wait_for_timeout(800)
 p.screenshot(path='/tmp/home11.png')
 print(p.evaluate('app.state'))
 for i in [11,12,14,13]:
  p.evaluate(f'app.jump({i})');p.wait_for_timeout(360);p.screenshot(path='/tmp/w'+str(i)+'.png')
 import json
 audit=p.evaluate(Path('audit.js').read_text())
 Path('audit.json').write_text(json.dumps(audit,indent=2))
 print(len(audit['cases']),audit['quay'])
 p.locator('#enter').click()
 p.keyboard.down('w')
 p.wait_for_function('app.state.z<77',timeout=20000)
 p.keyboard.up('w')
 print('crossed',p.evaluate('app.state'))
 p.locator('#section').click()
 p.locator('#tint').click()
 p.locator('#over').click()
 p.wait_for_timeout(400)
 p.screenshot(path='/tmp/plan11.png')
