from playwright.sync_api import sync_playwright
from pathlib import Path as P
import os,json
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/tmp/chromium'),args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 p=b.new_page(viewport={'width':1400,'height':900})
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)[:180]))
 p.goto(P('Sky-S14.html').resolve().as_uri())
 p.wait_for_timeout(600)
 print(errors)
 p.screenshot(path='/tmp/gallery14.png')
 for i in [3,1,0,2]:
  p.evaluate(f'app.selectView({i})')
  p.wait_for_timeout(300);p.screenshot(path='/tmp/hall14-'+str(i)+'.png')
 p.locator('#climb').click()
 p.wait_for_timeout(350);p.screenshot(path='/tmp/stair14.png')
 p.keyboard.down('w');p.wait_for_function("app.state.layer===1",timeout=30000);p.keyboard.up('w')
 print(p.evaluate('app.state'))
 p.wait_for_timeout(350);p.screenshot(path='/tmp/up14.png')
 print(errors)
 p.evaluate('app.move(0,-.5)')
 p.evaluate('app.move(3.2,0)')
 assert p.evaluate('app.state.x>113.1 && app.state.layer===1')
 p.evaluate('app.move(0,2.25)')
 assert p.evaluate('app.state.z>80')
 p.evaluate('app.move(0,-2.25);app.move(-3.2,0);app.move(0,6.8)')
 assert p.evaluate('app.state.layer===0 && app.state.z>84')
 p.locator('#enter').click()
 p.evaluate('app.move(0,-11.45)')
 assert p.evaluate('app.state.z<76')
 for i in [0,12,7,6]:
  p.evaluate(f"()=>{{let a=document.querySelector('#modules');a.value={i};a.dispatchEvent(new Event('input'))}}")
  assert p.evaluate('app.physical.assignments.filter(q=>q.level===0).length')==i
 p.locator('#find').click()
 p.wait_for_timeout(450)
 p.screenshot(path='/tmp/tracked.png')
 assert not errors,errors
 print('PASS walk, climb, turn, descend, street, reallocate')
 p.locator('#enter').click()
 p.evaluate('app.move(0,-5.45)')
 assert abs(p.evaluate('app.state.z')-81)<.01
 p.evaluate('app.move(3,0)')
 assert p.evaluate('app.state.x')<115.61
 p.locator('#climb').click()
 p.keyboard.down('w');p.wait_for_function('app.state.layer===1',timeout=35000);p.keyboard.up('w')
 p.keyboard.down('s');p.wait_for_function('app.state.layer===0',timeout=35000);p.keyboard.up('s')
 print('PASS keyboard descent')
 assert not errors,errors
