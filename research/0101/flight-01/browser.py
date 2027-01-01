from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
o=Path(sys.argv[1])
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=sys.argv[2],args=['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 p=b.new_page(viewport={'width':1340,'height':832})
 p.set_default_timeout(60000)
 errors=[]
 p.on("pageerror",lambda e:(errors.append(str(e)), print(str(e)[:200])))
 p.on('console',lambda m:print(m.type,m.text[:450]) if m.type=='error' else None)
 p.goto((o/'Flight-01.html').as_uri())
 p.wait_for_function('window.flightReview && document.querySelector("#read").textContent')
 def photo(path):
  p.evaluate("()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))))")
  p.screenshot(path=str(o/(path+'.png')),full_page=True)
 photo('earth')
 p.evaluate("document.getElementById('space').click()")
 photo('space')
 assert not errors
 p.evaluate("document.getElementById('next').click()")
 p.wait_for_function("window.flightReview.state.r.gates===1")
 p.evaluate("document.getElementById('take').click()")
 p.keyboard.down('a')
 p.wait_for_function("window.flightReview.live && window.flightReview.state.see().heading>-.1")
 p.keyboard.up('a')
 p.evaluate("document.getElementById('take').click()")
 assert not p.evaluate('window.flightReview.live')
 print('Orbital handoff verified')
 # Re-simulate each set of controls on the page. No pixel readback needed to compare trajectories.
 for realm in ['earth','space']:
  n=p.evaluate("""realm=>{
   const q=id=>document.getElementById(id), click=id=>q(id).click(), api=window.flightReview
   const seek=t=>{q('slider').value=t;q('slider').dispatchEvent(new Event('input'))}
   click(realm)
   let count=0
   for(let i=0;i<3;i++){
    seek(0);q('pilot').selectedIndex=i;q('pilot').dispatchEvent(new Event('change'))
    for(const route of ['original','divert']){
     seek(0);click(route)
     for(const mode of ['first','fixed','adaptive',...(realm==='space'?['even']:[])]){
      seek(0);click(mode)
      for(let j=0;j<3;j++){
       seek(0);q('scores').children[j].click()
       const r=api.recording;seek(r.inputs.length)
       const s=api.state.r
       if(r.end!==s.end||r.gates!==s.gates||Math.abs(r.endSpeed-s.endSpeed)>1e-6||
          r.splits.some((g,k)=>g.tick!==s.splits[k].tick)||Math.abs(r.maxBank-s.maxBank)>1e-6||
          Math.abs(r.time-s.time)>1e-6)throw Error([realm,i,route,mode,j,s.end,r.end,s.time,r.time])
       count++
      }
     }
    }
   }
   return count
  }""",realm)
  assert n==(54 if realm=='earth' else 72)
  print(realm,n,'verified')
 p.evaluate("""()=>{for(const id of ['earth','original','adaptive','reset','view','play'])document.getElementById(id).click()}""")
 p.wait_for_function("window.flightReview.state.tick>5")
 p.evaluate("""()=>{for(const id of ['play','reset','take'])document.getElementById(id).click()}""")
 p.keyboard.down('d')
 p.wait_for_function("window.flightReview.live && window.flightReview.state.e.bank>.1")
 p.keyboard.up('d')
 p.evaluate("""()=>{for(const id of ['take','view','next'])document.getElementById(id).click()}""")
 p.wait_for_function("window.flightReview.state.r.gates===1 && document.querySelector('#view').textContent.includes('Wing')")
 print('Aircraft handoff and cameras verified')
 p.set_viewport_size({'width':390,'height':844})
 assert p.evaluate("document.body.scrollWidth<=390")
 assert not errors,errors
 b.close()
