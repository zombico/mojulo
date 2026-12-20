import hashlib
expected={
  "Intact": "d6529cb1c965c68819b2e3d6055920f65bcca6c1d654f05e6b505853d960d088",
  "Removed": "6e9f591bf1f54c8ef258ffe2d828122869ae2f281accb80d6ef739566462b7b3",
  "Restored": "5589d7930b286e8b2acd9e6b6ccd34d3cbf008e76d6bb955aa1d32dc33eb30b3",
  "Moved": "e15f4178a9c99c4029070d144a8954ee5edb96a40ad859daa9ad25d60a2bfe46",
  "Replaced": "7d7cd45aefc3af98666d286574f90b98a57ad25755fd28b9de3ef5d6f00620b4"
}
from playwright.sync_api import sync_playwright
from pathlib import Path as P
import os,json
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/tmp/chromium'),args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 p=b.new_page(viewport={'width':1400,'height':900})
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)[:180]))
 p.goto(P('Sky-S13.html').resolve().as_uri())
 p.wait_for_timeout(600)
 print(errors)
 p.screenshot(path='/tmp/S13a.png')
 for i,k in enumerate(['Intact','Removed','Moved','Replaced','Restored']):
  p.locator('#dock button').nth(i).click(timeout=5000)
  assert hashlib.sha256(p.evaluate('JSON.stringify(app.physical)').encode()).hexdigest()==expected[k],k
  if i==2:p.screenshot(path='/tmp/S13b.png')
  assert p.evaluate('app.valid(111.2,79.5)')==(i not in [2,3])
  assert p.evaluate('()=>{for(let i=0;i<15;i++)for(let j=0;j<=110;j++)if(!app.valid(112.32+i*.097,75+j/10))return false;return true}')
 print('presets passed')
 p.locator('#plan').click(position={'x':150,'y':100})
 assert 'reserved' in p.locator('#notice').inner_text()
 p.locator('#plan').click(position={'x':80,'y':145})
 assert p.evaluate('app.trial.which')=='Moved'
 assert p.evaluate('app.trial.trace.pose[2]')!=79.5
 p.locator('#standard').click()
 p.locator('#follow').click()
 p.locator('#enter').click()
 p.keyboard.down('w');p.wait_for_function('app.state.z<77',timeout=30000);p.keyboard.up('w')
 print('crossed',p.evaluate('app.state'))
 assert not errors,errors
