from playwright.sync_api import sync_playwright
from pathlib import Path
import os
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/tmp/chromium'),args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 p=b.new_page(viewport={'width':1200,'height':800})
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)[:250]))
 p.goto(Path('Sky-S18.html').resolve().as_uri())
 print(errors,flush=True)
 for i in [0,1,8,7,3,5,2,6,4]:
  ok=p.evaluate(f'study.jump({i});study.valid(study.pos[0],study.pos[2],study.pos[1])')
  print(i,ok,flush=True)
  if i not in [0,8]: assert ok
  p.evaluate('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(1))))')
  p.screenshot(path=f'/tmp/bw{i}.png')
 for path in ['route','lower']:
  assert p.evaluate(f'study.start(study.{path});study.guide(100);Math.hypot(...study.pos.map((v,i)=>v-study.{path}.at(-1)[i]))<0.01')
 assert not errors,errors
 print('passed',flush=True)
