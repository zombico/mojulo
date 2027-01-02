from pathlib import Path
from playwright.sync_api import sync_playwright
import os,sys
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.environ['CHROMIUM'],args=['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':1280,'height':800},device_scale_factor=.60)
 p.context.set_offline(True);p.set_default_timeout(90000)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)[:300]))
 p.on('console',lambda e:errors.append(e.text[:520]) if e.type=='error' else None)
 p.add_init_script("const rAF=requestAnimationFrame.bind(window);window.requestAnimationFrame=cb=>{if(cb.name==='loop'){window.live=cb;return 0}return rAF(cb)}")
 p.goto(Path('Artesia-09G.html').resolve().as_uri())
 p.wait_for_function('!!window.crossing',timeout=150000)
 p.evaluate("crossing.yard.exit()")
 def snap(n):
  if '--shots' in sys.argv:p.screenshot(path=n+'.jpg',quality=92)
  print(n,flush=True)
 def click(name):p.locator('#'+name+'7').click(timeout=150000)
 snap("gallery");p.locator("#iron8").click();p.locator("#salute8").click();p.evaluate("crossing.studio.draw(1.6)");snap("knight")
 assert p.evaluate("crossing.studio.outfit===1")
 p.locator("#coast8").click();p.evaluate("crossing.paint()")
 snap('title')
 p.locator('#looks7 button').nth(2).click()
 assert p.evaluate('crossing.style===2')
 p.keyboard.press('1');assert p.evaluate('crossing.style===0')
 click('field');p.locator('#flights7 button').last.click()
 assert p.evaluate("crossing.route==='Meadow'")
 p.evaluate('for(let k=0;k<96;k++)crossing.step()')
 click('stop')
 state=p.evaluate('JSON.stringify(crossing.state)')
 p.keyboard.press("b");p.evaluate("crossing.step()");assert p.evaluate("crossing.studio.active")
 p.keyboard.press("j");p.keyboard.press("b");assert p.evaluate("!crossing.studio.active && crossing.studio.outfit===0")
 p.keyboard.press("j");assert p.evaluate("crossing.studio.outfit===1")
 for j in [0,1,2]:
  if j==1:click('cycle')
  if j==2:p.keyboard.press('v')
  p.evaluate('crossing.paint();crossing.step()')
  assert p.evaluate('crossing.style')==j
  assert p.evaluate('JSON.stringify(crossing.state)')==state
  snap('hold'+str(j))
 p.keyboard.press('h');p.keyboard.press('v');assert p.evaluate('crossing.style===0')
 p.keyboard.press('h');click('quit')
 print('Title selector, paused meadow, style button and keyboard preserve state.',flush=True)
 click('start');p.locator('#skip9').click()
 p.evaluate("live(1)");p.keyboard.down('w');p.evaluate("live(170)");p.keyboard.up('w')
 assert p.evaluate("crossing.state.z<39")
 snap('run')
 p.keyboard.press('h');assert not p.locator('#hud7').is_visible()
 p.mouse.click(480,260);assert p.locator('#hud7').is_visible()
 click('scenic');assert not p.locator('#hud7').is_visible()
 p.keyboard.press('h');assert p.locator('#hud7').is_visible()
 print('Hide HUD, restore by pointer, hide by icon, restore by keyboard passed.',flush=True)
 click('open');snap('map')
 saved=p.evaluate("localStorage.getItem('artesia.wings.ar07')")
 assert saved
 for i,(name,num) in enumerate([('Wing',432),('Water',460),('Sail',455),('Ridge',649),('Meadow',216)]):
  p.locator('#flights7 button').nth(i).click(timeout=150000)
  assert p.evaluate('crossing.route')==name
  def seek(target):
   return p.evaluate('''target=>{for(let j=crossing.cursor;j<target&&!crossing.state.lit;j++)crossing.step();crossing.paint();return [crossing.state.lit,crossing.state.rescues,crossing.cursor]}''',target)
  seek(num);snap(name)
  if i==0:seek(804);snap('flight')
  p.keyboard.press(str(i%3+1))
  result=seek(1600)
  print(result,flush=True)
  assert result==[True,0,[973,1048,965,1401,1414][i]]
  p.locator('#skip9').click();snap('end'+name)
  assert p.evaluate("localStorage.getItem('artesia.wings.ar07')")==saved
  click('ceres');p.evaluate('live(800)')
  p.locator('#island').click(timeout=150000)
  click('field')
 click('close');click('start')
 assert p.evaluate('JSON.stringify(crossing.state)')==saved
 click('open');p.locator('#flights7 button').nth(0).click();seek(775)
 click('stop');p.evaluate('crossing.step()');assert p.evaluate('crossing.cursor')==775
 click('take');p.keyboard.press('x');p.evaluate('crossing.step()')
 assert p.evaluate("crossing.state.mode==='air'&&!crossing.route")
 click('open');click('home')
 p.set_viewport_size({'width':390,'height':844});p.evaluate('live(1100)');snap('mobile')
 print('keyboard, menu, five complete replays, save isolation, title switch, resume and takeover passed',flush=True)
 assert not errors,errors
 b.close()
