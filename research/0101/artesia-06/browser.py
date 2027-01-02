"""Run verify.mjs, then exercise its first recording in the built game offline."""
from pathlib import Path
import json,os,sys
from playwright.sync_api import sync_playwright
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.environ.get('CHROMIUM'),args=['--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 p=b.new_page(viewport={'width':1216,'height':784},device_scale_factor=.58)
 p.context.set_offline(True)
 p.set_default_timeout(90000)
 errors=[]
 p.on('pageerror',lambda e:(errors.append(str(e)[:230]),print(str(e)[:230],flush=True)))
 p.on('console',lambda m:errors.append(m.text[:500]) if m.type=='error' else None)
 p.on('dialog',lambda d:d.accept())
 p.add_init_script("const raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=cb=>{if(cb.name==='loop'){window.live=cb;return 0}return raf(cb)}")
 p.goto(Path('Artesia-06.html').resolve().as_uri())
 p.wait_for_function("!!window.review && !!window.live")
 def capture(name):
  if '--capture' in sys.argv:p.screenshot(path=name+'.jpg',quality=95)
 capture('landing')
 p.locator('#watch').click()
 assert p.evaluate("review.replay && review.game.reef.inside")
 p.locator('#play').click()
 p.locator('#nextRoom').click()
 assert p.evaluate("review.game.reef.live")
 p.locator('#take').click()
 assert p.evaluate("!review.replay && review.game.reef.inside")
 p.keyboard.press('m')
 assert 'Court' in p.locator('#spread').inner_text()
 p.keyboard.press('m')
 p.keyboard.press('p')
 p.locator('#title').click()
 before=p.evaluate('localStorage.getItem("artesia.ceres.ar06")')
 p.locator('#watch').click()
 p.evaluate('for(let i=0;i<5600;i++)review.screenStep();review.paint()')
 assert p.evaluate("review.game.has('storm') && !review.game.reef.inside")
 assert p.evaluate('localStorage.getItem("artesia.ceres.ar06")')==before
 p.locator('#endShow').click()
 p.locator('#dive').click()
 assert p.evaluate("review.game.reef.inside && review.game.has('ramba') && !review.game.flags.chest")
 p.keyboard.down('w')
 p.evaluate("live(10);live(178);live(344);live(516)")
 p.keyboard.up('w')
 p.keyboard.down('k')
 p.evaluate('for(let i=1;i<=12;i++)live(516+i*170)')
 p.keyboard.up('k')
 assert p.evaluate('review.game.reef.live')
 print('Replay, room skip, takeover, save isolation, direct start, keyboard ward passed.',flush=True)
 p.keyboard.press('p')
 p.locator('#title').click()
 p.locator('#begin').click()
 capture('approach')
 record=json.loads(Path('journey.json').read_text())
 data=p.evaluate("""inputs=>{
   const route=[]
   for(const i of inputs){
    const a=review.game,prev=a.hist.length
    review.tick(i)
    if(a.hist.length!==prev)route.push(a.hist.at(-1))
   }
   review.paint()
   review.save()
   return [route,review.game.saveData()]
 }""",record['record'])
 assert data[1]==record['expected']
 print('Offline replay',len(record['record']),data[0],flush=True)
 capture('return')
 p.keyboard.press('m')
 assert p.locator('#chart').is_visible()
 assert 'causeway' in p.locator('#spread').inner_text()
 p.keyboard.press('m')
 p.keyboard.press('p')
 with p.expect_download() as dl:p.locator('#export').click()
 file=dl.value.path()
 assert file.read_text()==data[1]
 p.locator('#title').click()
 p.locator('#resume').click()
 assert p.evaluate('review.game.saveData()')==data[1]
 p.evaluate('review.begin(false)')
 p.keyboard.down('w')
 p.evaluate('live(10);live(170)')
 p.keyboard.up('w')
 assert p.evaluate('review.game.hero.p[1]')<56.5
 p.keyboard.press('c');p.keyboard.press('c')
 p.evaluate('live(320);live(480);live(640);live(800)')
 capture('portrait')
 p.set_viewport_size({'width':390,'height':844})
 p.keyboard.press('m')
 assert p.evaluate("document.querySelector('#leaf').scrollWidth<=document.querySelector('#leaf').clientWidth+1")
 capture('small')
 p.keyboard.press('m')
 p.keyboard.press('p')
 p.locator('#file').set_input_files(str(file))
 p.wait_for_function('review.game.has("crown")')
 assert p.evaluate('review.game.saveData()')==data[1]
 assert not errors,errors
 print('Title, start, map, export, resume, new journey, keyboard movement, view, narrow map, import passed.')
 b.close()
