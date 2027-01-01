from playwright.sync_api import sync_playwright, Error
from pathlib import Path
import sys
o=Path(sys.argv[1])
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=sys.argv[2],args=['--no-sandbox','--single-process','--no-zygote','--disable-gpu-shader-disk-cache','--disable-extensions','--disable-background-networking','--disable-breakpad','--js-flags=--max-old-space-size=192','--num-raster-threads=2','--renderer-process-limit=2','--disable-gpu-watchdog','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 p=b.new_page(device_scale_factor=.25 if '--skip-photos' in sys.argv else 1,viewport={'width':1216,'height':814})
 p.set_default_timeout(120000)
 errors=[]
 p.on("pageerror",lambda e:(errors.append(str(e)), print(str(e)[:200])))
 p.on('console',lambda m:print(m.type,m.text[:450]) if m.type=='error' else None)
 # Run the complete DOM and controls but keep SwiftShader idle during numerical checks.
 if '--scores' in sys.argv:
  p.add_init_script("""const animate=requestAnimationFrame.bind(window)
  window.requestAnimationFrame=cb=>animate(cb.name==='loop'?()=>{}:cb)""")
 p.goto((o/'Flight-04.html').as_uri()+('#orbit' if '--orbit' in sys.argv else ''))
 p.wait_for_function('window.formationReview && document.querySelector("#badge").textContent')
 def paint():
  p.evaluate("()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))))")
 def photo(name):
  paint()
  for attempt in range(3):
   try:
    p.screenshot(path=str(o/(name+'.png')),full_page=True)
    break
   except Error:
    if attempt==2: raise
    paint()
  print('view',name)
 def click(*ids):
  p.evaluate("ids=>ids.forEach(id=>document.getElementById(id).click())",ids)
 if '--skip-photos' not in sys.argv and '--scores' not in sys.argv:
  if '--orbit' not in sys.argv: photo('coast')
  if '--orbit' not in sys.argv: click('space')
  photo('orbit')
  if '--orbit' in sys.argv: b.close();sys.exit(0)
  click('earth','case')
  photo('crossing')
  p.evaluate("document.querySelectorAll('#summary button')[4].click()")
  click('near')
  photo('room')
 import csv
 with open(o/'results.csv') as f:
  rows=list(csv.DictReader(f))
 p.set_viewport_size({'width':820,'height':840})
 for realm in ('earth','space'):
  click(realm)
  for shape in (() if '--live' in sys.argv else ('wedge','line','column')):
   got=p.evaluate("""shape=>{
    const $=id=>document.getElementById(id),r=formationReview,rows=[]
    const set=(id,v)=>{const b=$(id);b.value=v;b.dispatchEvent(new Event('change'))}
    $('start').click();set('shape',shape)
    for(const spacing of [36,48,72]){
     set('spacing',spacing)
     for(const loss of ['none','left','right']){
      set('loss',loss)
      for(const mode of ['echo','point','follow','pace','yield']){
       set('mode',mode)
       $('end').click()
       const g=r.sim.grade()
       if(r.sim.sims.some(s=>s.tick!==r.sim.tick))throw Error('clock mismatch')
       rows.push([g.endError,g.peakError,g.offStationSeconds,g.closest,g.progress,g.rejoinSeconds,g.complete])
       $('start').click()
      }
     }
    }
    return rows
   }""",shape)
   expected=[[float(x[k]) for k in ['endError','peakError','offStationSeconds','closest','progress']]+
             [float(x['rejoinSeconds']) if x['rejoinSeconds'] else None,x['complete']=='true']
             for x in rows if x['shape']==shape and x['realm']==realm]
   assert got==expected,(shape,realm,[(a,b) for a,b in zip(got,expected) if a!=b][:2])
   print('matches',realm,shape,len(got))
  click('case')
  assert p.evaluate('formationReview.sim.clearance<0')
  p.evaluate("document.querySelectorAll('#summary button')[4].click()")
  click('near')
  assert p.evaluate('formationReview.sim.clearance>0')
  click('stress','end')
  assert not p.evaluate("formationReview.sim.grade().complete")
  click('stress','start')
  if '--scores' in sys.argv: continue
  p.evaluate("document.querySelectorAll('#seats button')[1].click()")
  click('take')
  p.keyboard.down('a')
  p.wait_for_function('formationReview.live && formationReview.sim.pads.some(x=>x[1][1]<0)')
  p.keyboard.up('a')
  click('take','start','play')
  p.wait_for_function('formationReview.sim.tick>3')
  click('play')
  print('takeover',realm)
 click('earth','start')
 p.set_viewport_size({'width':390,'height':844})
 paint()
 if '--skip-photos' not in sys.argv and '--scores' not in sys.argv: photo('mobile')
 assert p.evaluate("document.body.scrollWidth<=390")
 assert not errors,errors
 print('verified mobile width')
 b.close()
