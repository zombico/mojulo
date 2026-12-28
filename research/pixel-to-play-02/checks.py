"""Run with Python Playwright and CHROME set to a Chromium executable."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import os,sys
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROME','/tmp/chromium'),args=['--no-sandbox','--enable-unsafe-swiftshader'])
 for name in sys.argv[1:] or [s.split('|')[0] for s in Path('titles').read_text().splitlines()]:
  errors=[]
  p=b.new_page(viewport={'width':1280,'height':720})
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.goto(Path(name+'/game.html').resolve().as_uri())
  p.wait_for_timeout(350)
  def hold(key,ms):
   p.keyboard.down(key);p.wait_for_timeout(ms);p.keyboard.up(key)
  ev=p.evaluate
  if name=='samurai':
   hold('w',600);assert ev('z>0')
   p.keyboard.press('Space');assert ev('atk>0')
   p.keyboard.press('r');assert ev('z===0')
   p.keyboard.down("w");p.keyboard.down("Space")
   print(ev("()=>{for(let i=0;i<2200&&!end;i++)step(1/60);return [end,kills,hp]}"))
  if name=='mech':
   hold('j',1600);assert ev('e.h<100')
   p.keyboard.press('p');assert ev('paused')
  if name=='farm':
   crop=ev('''()=>{let r=c.getBoundingClientRect();return [r.x+(X+14)*r.width/480,r.y+(Y+14)*r.height/270]}''')
   for _ in range(3):p.mouse.click(*crop)
   assert ev('s.b[0]===1 && s.f[0][2]')
   p.get_by_text('Fern',exact=True).click();assert p.locator('dialog').is_visible()
  if name=='horror':
   p.click('#start');before=ev('y');hold('w',720);assert ev('y')<before
   p.keyboard.press('m');assert ev('show')
   p.keyboard.press('p');assert ev('mode===2')
  if name=='kingdom':
   before=ev('Y');hold('s',500);assert ev('Y')>before
   p.keyboard.press('m');assert ev('map')
   p.keyboard.press('Escape');assert not ev('map')
  if name=='platform':
   before=ev('[x,y]');hold('d',130);assert ev('x')>before[0]
   hold('Space',130);assert ev('y')<before[1]
   p.keyboard.press('Shift');assert ev('!charge')
   p.keyboard.press('p');assert ev('paused')
  assert not errors,errors
  print('PASS',name)
  p.close()
