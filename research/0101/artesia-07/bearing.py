"""Check contact invariants on the actual two cast exports, then play the reef offline."""
from pathlib import Path
import os,sys,tempfile
from playwright.sync_api import sync_playwright
src=Path('Artesia-09G.html').read_text()
with tempfile.TemporaryDirectory(dir='.') as tmp,sync_playwright() as w:
 game=Path(tmp)/'test.html'
 game.write_text(src.replace('window.crossing=api','window.castCheck={T,castCache,figurePlayer,dress8,motion};window.crossing=api'))
 b=w.chromium.launch(executable_path=os.environ['CHROMIUM'],args=['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':1120,'height':760},device_scale_factor=.6)
 p.context.set_offline(True);p.set_default_timeout(150000)
 errors=[]
 p.on('pageerror',lambda e:(errors.append(str(e)[:250]),print(str(e)[:250],flush=True)))
 p.on('console',lambda e:errors.append(e.text[:350]) if e.type=='error' else None)
 p.add_init_script("const raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=cb=>{if(cb.name==='loop'){window.live=cb;return 0}return raf(cb)}")
 p.goto(game.resolve().as_uri())
 p.wait_for_function('!!window.crossing')
 p.evaluate("crossing.yard.exit()")
 print(p.evaluate("""()=>{
 const {T,castCache,figurePlayer,dress8,motion}=castCheck
 const road=castCache.get('road'),guard=castCache.get('artesia')
 if(JSON.stringify(road.bones)!==JSON.stringify(guard.bones))throw Error('incompatible rig')
 let cases=0
 for(const id of ['road','artesia']){
   const actor=figurePlayer(new T.Group(),id),kit=dress8(actor)
   if(actor.skin.geometry===castCache.get(id).geo)throw Error('shared geometry mutated')
   const joints=road.bones.map(x=>actor.at(x.id))
   const sig=()=>joints.filter(a=>/^(foot|toes|thigh|shank)/.test(a.id)||id==='artesia'&&/^(hand|foreArm|upperArm)/.test(a.id)).flatMap(a=>a.bone.matrix.toArray()).join(',')
   for(let k=0;k<2;k++)for(let i=0;i<132;i++){
    const t=i/30,run=i>=70,phase=i/motion.frames.length
    const clip=id==='artesia'?['mv_guard_sword','dodge_roll','mv_sword_cut-1','hitHigh'][i%4]:run?'forward':'idle'
    actor.play(clip,phase,true,i,0)
    const before=sig(),s={step:phase*2.5,mode:id==='artesia'?'guard':'foot',clock:i,vx:0,vz:run?-5:0}
    kit.act(k,t,s,'salute',t,id==='road'?{bank:Math.sin(t),impact:.5}:null)
    if(before!==sig())throw Error('lost contact '+clip)
    for(const a of joints)if(!a.bone.matrix.elements.every(Number.isFinite))throw Error('bad joint '+a.id)
    cases++
   }
 }
 return cases+' poses. Leg matrices preserved throughout, sword and guard arms preserved in combat.'
 }"""),flush=True)
 def snap(name):
  if '--shots' in sys.argv:p.screenshot(path=name+'.jpg',quality=95)
 p.locator('#run8').click()
 p.evaluate("crossing.studio.draw(.6)");snap('run8')
 p.locator('#play8').click()
 p.evaluate("live(100);live(220)")
 assert p.evaluate("crossing.studio.time===0")
 p.keyboard.press('j');assert p.evaluate("crossing.studio.outfit===1")
 p.set_viewport_size({'width':390,'height':844})
 p.evaluate("crossing.studio.draw(.6)");snap('narrow8')
 p.set_viewport_size({'width':1120,'height':760})
 p.locator('#coast8').click()
 p.locator('#back7').click()
 p.locator('#dive').click()
 p.locator('#skip9').click()
 p.keyboard.press('c');p.keyboard.press('c')
 p.evaluate("review.paint()");snap('reef8')
 p.keyboard.press('b')
 assert p.evaluate("crossing.studio.outfit===0")
 p.evaluate("review.paint()");snap('reef8a')
 p.keyboard.down('j');p.evaluate("live(1);live(60)");p.keyboard.up('j')
 assert p.evaluate('review.game.hero.cd>0')
 p.keyboard.press('p');p.locator('#title').click()
 saved=p.evaluate('localStorage.getItem("artesia.ceres.ar06")')
 p.locator('#watch').click()
 p.evaluate("for(let i=0;i<5600;i++)review.screenStep();review.paint()")
 assert p.evaluate("review.game.has('storm') && !review.game.reef.inside")
 assert p.evaluate('localStorage.getItem("artesia.ceres.ar06")')==saved
 assert not errors,errors
 print('Paused switch, narrow display, both reef looks, J sword input and Storm Reef completion with save isolation passed.')
 b.close()
