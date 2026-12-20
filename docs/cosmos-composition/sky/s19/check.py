from playwright.sync_api import sync_playwright
from pathlib import Path
import os
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/tmp/chromium'),args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 p=b.new_page(viewport={'width':1080,'height':720})
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)[:250]))
 p.goto(Path('Sky-S19.html').resolve().as_uri())
 print(errors,flush=True)
 for i in [0,10,3,4,2,8,7,6,5,1]:
  ok=p.evaluate(f'study.jump({i});study.valid(study.pos[0],study.pos[2],study.pos[1])')
  print(i,ok,flush=True)
  if i not in [0,8,10]: assert ok
  p.evaluate('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(1))))')
  p.screenshot(path=f'/tmp/s19-{i}.png')
  if i in [0,10,3,8]:
   p.locator("#old").click()
   p.screenshot(path=f"/tmp/s18-{i}.png")
   p.locator("#new").click()
 p.locator("#old").click();assert "on" in p.locator("#old").get_attribute("class")
 p.locator("#new").click()
 p.locator('#rain').click()
 assert '29.7%' in p.locator('#stats').inner_text()
 p.locator('#test1').click()
 assert '2.0%' in p.locator('#stats').inner_text()
 p.locator('#rain').click()
 for path in ['route','lower']:
  assert p.evaluate(f'study.start(study.{path});study.guide(100);Math.hypot(...study.pos.map((v,i)=>v-study.{path}.at(-1)[i]))<0.01')
 assert not errors,errors
 print('passed',flush=True)
