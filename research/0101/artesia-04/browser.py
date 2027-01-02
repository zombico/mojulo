from playwright.sync_api import sync_playwright
from pathlib import Path
import itertools,os
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.environ.get('CHROMIUM','/tmp/chromium'),args=['--no-sandbox','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':1440,'height':900},device_scale_factor=.75)
 p.context.set_offline(True)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.set_default_timeout(5000)
 p.goto(Path('Artesia-04-Atlas.html').resolve().as_uri())
 def shot(name):p.screenshot(path=name+'.jpg',quality=90,full_page=True)
 def go(x):p.locator(x).first.click()
 def see(x):go('#pins [data-id='+x+']')
 def advance(x):
  see(x)
  go('#effect')
 shot('landing')
 go('[data-page=hero]');shot('model')
 go('[data-page=book]');go('[data-choice="2"]');shot('proposal')
 go('[data-jump=ruins]')
 for path in itertools.permutations(['athlan','letzo','khabar']):
  go('#reset')
  see('city');assert not p.locator('#effect').count()
  advance('ruins');advance('reef')
  assert p.locator('#trail .open').count()==3
  for j,k in enumerate(path):
   advance(k)
   if k=='athlan' and j==0:shot('lamp')
   assert p.locator('#lines .back').count()==1
   go('#notes .textlink')
   assert p.locator('#lines .back').count()==1
   if j<2:
    see('city');assert not p.locator('#effect').count()
  advance('city')
  assert p.locator('#trail .done').count()==6
  go('#undo');assert p.locator('#effect').count()==1
  print(path,'ok',flush=True)
 go('#reset');p.set_viewport_size({'width':390,'height':844})
 p.select_option('#pick','letzo');shot('phone')
 for page in ['atlas','book','hero']:
  go('[data-page='+page+']')
  assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
 assert not errors,errors
 b.close()
