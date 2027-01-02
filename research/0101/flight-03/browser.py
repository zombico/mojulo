from playwright.sync_api import sync_playwright, Error
from pathlib import Path
import sys
o=Path(sys.argv[1])
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=sys.argv[2],args=['--no-sandbox','--num-raster-threads=2','--renderer-process-limit=2','--disable-gpu-watchdog','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 p=b.new_page(viewport={'width':1240,'height':814})
 p.set_default_timeout(120000)
 errors=[]
 p.on("pageerror",lambda e:(errors.append(str(e)), print(str(e)[:200])))
 p.on('console',lambda m:print(m.type,m.text[:450]) if m.type=='error' else None)
 p.goto((o/'Flight-03.html').as_uri())
 p.wait_for_function('window.fleetReview && document.querySelector("#name").textContent')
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
  click('threshold')
  photo('threshold')
  click('contact','camera','camera')
  photo('contact')
  click('reverse')
  assert p.evaluate('fleetReview.focus===2 && fleetReview.sims[2].result.precision')
  p.evaluate("document.querySelector('#fit button').click()")
  assert p.evaluate('!fleetReview.sims[2].result.precision')
  photo('timing')
  p.evaluate("document.querySelectorAll('#results button')[1].click()")
  click('camera','camera')
 p.set_viewport_size({'width':760,'height':840})
 import csv
 with open(o/'results.csv') as stream:
  rows=list(csv.DictReader(stream))
 got=p.evaluate("""()=>{
  const $=id=>document.getElementById(id),r=fleetReview
  const results=[]
  function choose(id,k){
   const b=$(id);b.selectedIndex=k;b.dispatchEvent(new Event('change'))
  }
  $('contact').click()
  for(let i=0;i<4;i++){
   $('weather').children[i].click()
   for(let g=0;g<(i===3?24:1);g++){
    if(i===3)choose('delay',g)
    for(let j=0;j<3;j++){
     choose('pilot',j)
     const counts=[[],[],[]]
     for(let k=0;k<7;k++){
      choose('mode',k)
      r.sims.forEach((s,index)=>{
       const a=s.result
       if(!a||r.lines[index].tick!==a.tick)throw Error('wrong event')
       counts[index].push([a.outcome,...[a.seconds,a.x,a.y,a.sink,a.vy,a.nose,a.roll,a.speed].map(x=>x.toFixed(3)),a.missed.join('|')])
      })
     }
     results.push(...counts.flat())
    }
   }
  }
  return results
 }""")
 assert len(got)==len(rows)==1701
 for r,observed in zip(rows,got):
  expected=list(r.values())[5:]
  assert expected==observed,(r,observed)
 print(len(got),'matches')
 def choose(key,k):
  p.evaluate("""([id,k])=>{const b=document.getElementById(id);b.selectedIndex=k;b.dispatchEvent(new Event('change'))}""",[key,k])
 p.evaluate("document.getElementById('weather').children[1].click()")
 choose('mode',0)
 choose('sync',1)
 click('start')
 assert p.evaluate("fleetReview.sims.every(s=>s.tick===0)")
 click('threshold')
 assert p.evaluate("fleetReview.sims.every(s=>s.tick===fleetReview.time || s.result)")
 choose('sync',0)
 click('flare')
 assert p.evaluate("fleetReview.sims.every((s,i)=>fleetReview.lines[i].tick-s.tick===fleetReview.lines[0].tick-fleetReview.sims[0].tick)")
 p.evaluate("document.querySelector('#third button').click()")
 assert p.evaluate("fleetReview.focus===2")
 click('threshold','take')
 p.keyboard.down('e')
 p.wait_for_function("fleetReview.live && fleetReview.sims[2].e.slip > .02")
 p.keyboard.up('e')
 click('take','start','play')
 p.wait_for_function('fleetReview.time>3')
 click('play','camera','camera','camera')
 paint()
 p.set_viewport_size({'width':390,'height':844})
 paint()
 if '--skip-photos' not in sys.argv: photo('mobile')
 assert p.evaluate("document.body.scrollWidth<=390")
 assert not errors,errors
 print('verified time sync, event sync, camera, takeover and mobile')
 b.close()
