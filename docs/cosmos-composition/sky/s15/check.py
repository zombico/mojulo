from playwright.sync_api import sync_playwright
from pathlib import Path as P
import os,json
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/tmp/chromium'),args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 p=b.new_page(viewport={'width':1400,'height':900})
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)[:180]))
 p.goto(P('Sky-S15.html').resolve().as_uri())
 p.wait_for_timeout(600)
 print(errors)
 p.screenshot(path='/tmp/start15.png')
 for i in [1,2,3]:
  p.evaluate(f'app.choose({i})')
  p.wait_for_timeout(340)
  p.screenshot(path='/tmp/h15-'+str(i)+'.png')
  p.locator('#gnd').click()
  p.locator('#enter').click()
  p.evaluate('app.move(0,-11.45)')
  assert p.evaluate('app.state.z<76')
  for j in [0,1]:
   if j:p.locator('#mirror').click()
   if i>1:
    p.locator('#climb').click()
    p.evaluate('app.move(0,-6.85)')
    assert p.evaluate('app.state.layer===1')
    p.evaluate('app.move(0,6.85)')
    assert p.evaluate('app.state.layer===0')
   p.locator('#find').click()
  print(i,errors)
 for n in ['3.6','7.2']:
  p.get_by_text(n+' m²',exact=True).click()
  assert p.evaluate('app.physical.decision.voidWidth*3').__round__(1)==float(n)
 saved=p.evaluate('app.physical.physicalRevision')
 p.get_by_text('10.8 m²',exact=True).click()
 print(p.locator('#message').inner_text())
 assert saved==p.evaluate('app.physical.physicalRevision')
 assert 'retained' in p.locator('#message').inner_text()
 assert not errors,errors
