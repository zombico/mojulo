"""Offline checks of both performances, bow input, review controls and return path."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import os,sys
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.environ['CHROMIUM'],args=['--no-zygote','--disable-background-networking','--disable-extensions','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage','--js-flags=--optimize-for-size','--disable-gpu-shader-disk-cache'])
 p=b.new_page(viewport={'width':1240,'height':760},device_scale_factor=.58)
 p.context.set_offline(True);p.set_default_timeout(150000)
 errors=[]
 p.on('pageerror',lambda e:(errors.append(str(e)[:270]),print(str(e)[:270],flush=True)))
 p.on('console',lambda e:errors.append(e.text[:400]) if e.type=='error' else None)
 p.add_init_script("const raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=cb=>{if(cb.name==='loop'){window.live=cb;return 0}return raf(cb)}")
 p.goto(Path('Artesia-09E.html').resolve().as_uri())
 p.wait_for_function('!!window.crossing && !!window.live')
 p.locator('#yardTitle9').click()
 p.locator('#drill9').click()
 p.evaluate('window.school=crossing.yard')
 def press(k):p.keyboard.press(k)
 def click(name):p.locator('#'+name).click()
 def tick(n):p.evaluate('n=>{for(let i=0;i<n;i++)school.step()}',n)
 def show(name):
  p.evaluate('school.draw()')
  if '--shots' in sys.argv:p.screenshot(path=name+'.jpg',quality=92)
  print(name,flush=True)
 def state():return p.evaluate('school.state')
 def seek(i):p.locator('#time9').evaluate('(e,i)=>{e.value=i;e.dispatchEvent(new Event("input"))}',i)
 assert p.locator('#yard9').is_visible() and not p.locator('#way').is_visible()
 p.evaluate('live(1);live(101)');assert state()['t']==6
 seek(82);show('impact')
 p.evaluate('live(208)');assert state()['t']==82 and state()['cuts']==1
 click('attire9');assert state()['t']==82 and state()['k']==1
 seek(505);show('archer')
 click('look9');show('aim9')
 click('look9');p.mouse.move(300,200);p.mouse.down();p.mouse.move(433,243);p.mouse.up()
 seek(590);assert state()['hit']['score']==10
 click('auto9');click('speed9');p.evaluate('live(309);live(409)')
 assert state()['t']==1
 click('speed9');click('reset9')
 press('j');tick(75);press('j');tick(55);press('j');tick(80)
 assert state()['cuts']==1 and state()['index']==2
 p.keyboard.down('k');tick(269)
 assert state()['action']=='hold'
 show('archery')
 press('x');p.keyboard.up('k');tick(66)
 assert state()['action']=='bow' and not state()['shots']
 p.keyboard.down('k');tick(130);p.keyboard.down('ArrowLeft');tick(150);p.keyboard.up('ArrowLeft');p.keyboard.up('k')
 tick(68);assert state()['hit']['score']==0
 click('assist9')
 rect=p.locator('#bow9').bounding_box()
 p.mouse.move(rect['x']+12,rect['y']+12);p.mouse.down();tick(145)
 assert state()['action']=='hold'
 p.mouse.up();tick(65);assert state()['hits']==1 and state()['fired']==2
 show('freeplay')
 p.set_viewport_size({'width':390,'height':844})
 click('auto9');seek(87);show('mobile9')
 assert p.evaluate("Array.from(document.querySelectorAll('#yard9 button')).every(b=>!b.offsetWidth||b.getBoundingClientRect().right<=innerWidth+1)")
 click('exit9');p.evaluate('crossing.paint()');assert p.locator('#studio8').is_visible()
 click('yard8');assert p.locator('#yard9').is_visible()
 press('Escape');click('coast8')
 assert p.locator('#intro7').is_visible()
 p.set_viewport_size({'width':1120,'height':680})
 click('back7');click('dive')
 assert p.evaluate("review.game.reef.inside && !crossing.active")
 print('Clock, scrub, orbit, both rigs, three cuts, keyboard cancel and miss, pointer hit, narrow layout and Storm Reef handoff passed.')
 assert not errors,errors
 b.close()
