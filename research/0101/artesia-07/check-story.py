"""Step the shipping HTML offline. Optionally render four game views to a canvas with --frames."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import os,sys
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.environ['CHROMIUM'],args=['--disable-accelerated-2d-canvas','--disable-gpu-compositing','--disable-extensions','--disable-site-isolation-trials','--renderer-process-limit=1','--no-zygote','--disable-background-networking','--disable-extensions','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage','--js-flags=--optimize-for-size','--disable-gpu-shader-disk-cache'])
 p=b.new_page(viewport={'width':960,'height':540},device_scale_factor=.56)
 p.context.set_offline(True);p.set_default_timeout(150000)
 errors=[]
 p.on('pageerror',lambda e:(errors.append(str(e)[:270]),print(str(e)[:270],flush=True)))
 p.on('console',lambda e:errors.append(e.text[:400]) if e.type=='error' else None)
 p.add_init_script("const raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=cb=>{if(cb.name==='loop'){window.live=cb;return 0}return raf(cb)}")
 p.goto(Path('Artesia-09E.html').resolve().as_uri())
 p.wait_for_function('!!window.crossing && !!window.live')
 import json,base64
 doc=Path('base/Artesia-06.html').read_text()
 record=json.JSONDecoder().raw_decode(doc.split('const {walkthrough,outfits,motion,f,art,atlas}=',1)[1])[0]['walkthrough']['record']
 p.evaluate('''()=>{
  document.getElementById('view').addEventListener('webglcontextlost',()=>{window.lost=true})
  window.story=crossing.story
  window.panel=document.createElement("canvas")
  panel.width=1552;panel.height=916
  const g=panel.getContext("2d",{willReadFrequently:true})
  g.fillStyle="#091825";g.fillRect(0,0,panel.width,panel.height)
  window.savePanel=(i)=>{
   const x=8+i%2*772,y=8+Math.floor(i/2)*452
   g.drawImage(document.getElementById('view'),x,y,764,415)
   g.fillStyle='#fbd795';g.font='bold 13px sans-serif'
   g.fillText(['01     C R O W N   L I G H T','02     A R T E S I A','03     S A L T   S T A I R','04     S T O R M   R E E F'][i],x+9,y+437)
   g.fillStyle='#fff5e1';g.font='italic 17px Georgia';g.textAlign='right'
   g.fillText(document.getElementById('speech9').textContent || 'Three flashes across the Narrows.',x+752,y+437)
   g.textAlign='left'
  }
 }''')
 def check(expr): assert p.evaluate(expr),expr
 def click(k):p.locator('#'+k).click()
 def moment(t,i=-1):
  check('!window.lost')
  p.evaluate('([t,i])=>{story.advance(t);if(i>=0)savePanel(i)}',[t,i])
 def snap(n):
  print(n,flush=True)
  if '--shots' in sys.argv:p.screenshot(path=n+'.jpg',quality=94)
 check('!story.shot&&!document.getElementById("intro7").hidden')
 click('start7')
 check("story.shot.id==='signal'")
 p.keyboard.press('p')
 check('story.paused')
 p.evaluate('live(50);live(190);crossing.step()')
 check('story.shot.t===0&&crossing.state.t===0')
 p.keyboard.press('Escape')
 check('!story.shot&&crossing.state.t===0')
 p.keyboard.down('w');p.evaluate('for(let i=0;i<16;i++)crossing.step()');p.keyboard.up('w')
 check('crossing.state.z<39')
 click('open7');click('home7')
 saved=p.evaluate("localStorage.getItem('artesia.wings.ar07')")
 assert saved
 click('watch9')
 moment(1.24,0);moment(4.4,1)
 snap('signal')
 check('crossing.cursor===0&&crossing.state.t===0')
 p.keyboard.press('Space');check('story.shot.n===2')
 moment(9.5)
 check('!story.shot')
 p.evaluate('for(let i=0;i<974;i++)crossing.step()')
 check("story.shot.id==='answer'&&crossing.state.lit&&crossing.cursor===973")
 moment(1.4);snap('reply')
 click('skip9')
 check("!story.shot&&document.getElementById('reply9').textContent.includes('Gullwatch')")
 assert p.evaluate("localStorage.getItem('artesia.wings.ar07')")==saved
 print('Entry, pause, skip, movement, natural completion and replay isolation passed.',flush=True)
 click('descend9')
 check("story.shot.id==='salt'&&review.game.reef.inside&&review.game.has('ramba')")
 before=p.evaluate('review.game.saveData()')
 moment(1.8,2);moment(4.85,3)
 if '--frames' in sys.argv:
  data=p.evaluate("panel.toDataURL('image/jpeg',.965).split(',')[1]")
  Path('Artesia-Storyboards.jpg').write_bytes(base64.b64decode(data))
 moment(8.64)
 p.keyboard.press('k')
 p.evaluate("review.tick({guard:true});live(716)")
 assert p.evaluate('review.game.saveData()')==before
 check('review.game.t===0&&review.game.hero.guard===0')
 click('skip9');p.keyboard.down('k');p.evaluate("live(1400);live(1450)");p.keyboard.up('k')
 check("review.game.hero.guard>0&&!story.shot")
 print('Ward, camera hold, Salt Stair handoff and keyboard recovery passed.',flush=True)
 check('!window.lost')
 assert not errors, errors
 p.on('dialog',lambda d:d.accept())
 p.evaluate('review.begin(false,false)')
 stops=p.evaluate('''inputs=>{
  const beats=[]
  let j=0
  for(const input of inputs){
   review.tick(input);j++
   if(story.shot){
    beats.push([story.shot.id,j])
    if(story.shot.id==='freed')break
    story.stop()
   }
  }
  return beats
 }''',record)
 print(stops,flush=True)
 assert [s[0] for s in stops]==['salt','freed']
 check("review.game.has('storm')&&review.game.dialog&&review.game.stage('storm')===3")
 moment(1.65);snap('knot')
 moment(4.32);snap('free')
 moment(5.27);snap('above')
 moment(6)
 check('!story.shot&&!!review.game.dialog')
 p.evaluate('inputs=>{for(const i of inputs)review.tick(i)}',record[stops[-1][1]:])
 check("review.game.has('storm')&&!review.game.reef.inside")
 check('!window.lost')
 assert not errors,errors
 print('Full coast campaign reached the chained drake and returned ashore with the storm shard.',flush=True)
 b.close()
