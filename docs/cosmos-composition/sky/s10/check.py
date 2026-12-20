import os
from playwright.sync_api import sync_playwright
from pathlib import Path
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/tmp/chromium'),args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 p=b.new_page(viewport={'width':1400,'height':880})
 p.on('pageerror',lambda e:print(str(e)[:150]))
 p.on('console',lambda e:print(e.text[:160]) if e.type=='error' else None)
 p.goto(Path('Sky-S10.html').resolve().as_uri())
 p.wait_for_timeout(800)
 p.screenshot(path='/tmp/home.png')
 print(p.evaluate('app.state'))
 for i in [3,6,8,4,2]:
  p.evaluate(f'app.jump({i})');p.wait_for_timeout(360);p.screenshot(path='/tmp/v'+str(i)+'.png')
 import json
 audit=p.evaluate(Path('audit.js').read_text())
 Path('audit.json').write_text(json.dumps(audit,indent=2))
 print(audit['totals'],len(audit['routes']))
 p.evaluate('app.jump(3)')
 p.keyboard.down('w');p.wait_for_timeout(600);p.keyboard.up('w')
 assert p.evaluate('app.state.x')<120
 p.keyboard.press('f');p.keyboard.down('e');p.wait_for_timeout(600);p.keyboard.up('e')
 assert p.evaluate('app.state.y')>5.05
 p.locator('#tint').click()
 p.locator('#dock button').nth(1).click()
 p.evaluate('app.jump(2)')
 p.wait_for_timeout(400);p.screenshot(path='/tmp/area.png')
 print('OK')
