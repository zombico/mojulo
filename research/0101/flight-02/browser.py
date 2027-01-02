from playwright.sync_api import sync_playwright, Error
from pathlib import Path
import sys
o=Path(sys.argv[1])
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=sys.argv[2],args=['--no-sandbox','--disable-gpu-watchdog','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 p=b.new_page(viewport={'width':1340,'height':832})
 p.set_default_timeout(120000)
 errors=[]
 p.on("pageerror",lambda e:(errors.append(str(e)), print(str(e)[:200])))
 p.on('console',lambda m:print(m.type,m.text[:450]) if m.type=='error' else None)
 p.goto((o/'Flight-02.html').as_uri())
 p.wait_for_function('window.airReview && document.querySelector("#read").textContent')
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
 if '--skip-photos' not in sys.argv:
  photo('approach')
  click('flare')
  photo('flare')
  click('contact','view','view')
  photo('contact')
 else:
  click('contact','view','view')
 p.evaluate("document.querySelector('#weather').children[3].click();document.querySelectorAll('#summary button')[1].click()")
 assert p.evaluate("airReview.sim.result.missed.includes('drift')")
 if '--skip-photos' not in sys.argv:
  photo('gust')
 p.set_viewport_size({'width':760,'height':800})
 for i in range(4):
  count=p.evaluate("""i=>{
   const $=id=>document.getElementById(id),click=id=>$(id).click(),r=window.airReview
   click('start');$('weather').children[i].click()
   let n=0
   for(let j=0;j<3;j++){
    click('start');$('pilot').selectedIndex=j;$('pilot').dispatchEvent(new Event('change'))
    for(let k of ['final','contrast','first','locked','calm','north']){
     click('start');click(k);click('contact')
     const a=r.sim.result,b=r.recording
     if(!a||a.tick!==b.tick||a.outcome!==b.outcome||['x','y','nose','roll','vy','sink','speed'].some(key=>Math.abs(a[key]-b[key])>1e-6))throw Error([i,j,k,a,b])
     n++
    }
   }
   return n
  }""",i)
  print('replayed',count)
  paint()
  assert p.evaluate("""()=>{const r=airReview,o=r.sim.see()
    return r.wind.every((v,i)=>v===[o.windX,o.windY][i])&&r.drift.every((v,i)=>v===r.sim.drift[i])
  }""")
 p.evaluate("document.querySelector('#weather').children[3].click()")
 click('final','contact')
 import csv
 with open(o/'timing.csv') as stream:
  rows=list(csv.DictReader(stream))
 for start in range(24):
  got=p.evaluate('''start=>{
   const d=document.getElementById('delay')
   d.selectedIndex=start;d.dispatchEvent(new Event('change'))
   const results=[]
   for(const k of ['final','contrast']){
    document.getElementById(k).click()
    for(const b of document.querySelectorAll('#summary button')){
     b.click()
     const r=airReview.sim.result
     results.push([r.y.toFixed(3),r.vy.toFixed(3),String(+r.precision)])
    }
   }
   return results
  }''',start)
  expected=[[r['offset_m'],r['drift_mps'],r['precision']] for k in ['final','contrast']
            for r in rows if r['mode']==k and int(r['start_s'])==start]
  assert got==expected,(start,got,expected)
 print('verified 24 gust times')
 p.evaluate("document.querySelector('#weather').children[1].click()")
 click('final','threshold','take')
 p.keyboard.down('e')
 p.wait_for_function("airReview.live && airReview.sim.e.slip > .02")
 p.keyboard.up('e')
 click('take','view','start','play')
 p.wait_for_function("airReview.sim.tick>3")
 click('play','view','view')
 p.set_viewport_size({'width':390,'height':844})
 paint()
 assert p.evaluate('document.body.scrollWidth<=390')
 assert not errors,errors
 print('verified live controls and mobile width')
 b.close()
