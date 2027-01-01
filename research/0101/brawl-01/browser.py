"""Verify every recording through the actual offline World. Inspect the authored contact frames."""
import sys,json
from pathlib import Path
from playwright.sync_api import sync_playwright
out=Path(sys.argv[1]).resolve()
study=json.loads((out/'contacts.json').read_text())
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=sys.argv[2],args=['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 p=b.new_page(viewport={'width':1240,'height':800})
 p.set_default_timeout(120000)
 errors=[]
 p.on('pageerror',lambda e:(errors.append(str(e)[:180]),print(errors[-1])))
 p.goto((out/'Market-Street.html').as_uri())
 p.wait_for_function("window.__mojBrawl && document.querySelector('#contact output')?.textContent.includes('000')")
 def show(plan,hero,mode,frame):
  p.evaluate("""([plan,hero,mode,frame])=>{
   const root=document.getElementById('contact'),q=s=>root.querySelector(s)
   q('nav').children[plan].click()
   const sel=q('select')
   sel.selectedIndex=hero;sel.dispatchEvent(new Event('change'))
   q('[data-mode='+mode+']').click()
   const time=q('input');time.value=frame;time.dispatchEvent(new Event('input'))
  }""",[plan,hero,mode,frame])
  p.evaluate('()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true))))')
  return p.evaluate("""()=>[window.__mojBrawl.room.s.f,window.__mojBrawl.room.s.bodies.map(b=>Math.max(0,b.hp)),document.querySelector('#event').textContent]""")
 for i,frame in enumerate([123,459,306]):
  a=study['studies'][i]
  show(i,a['fighter'],'play',0)
  p.evaluate("document.querySelector('#impact').click()")
  p.wait_for_function("n=>window.__mojBrawl.room.s.f===n && document.querySelector('#contact output').textContent.includes(String(n))",arg=frame)
  print('contact',a['name'],p.evaluate("document.querySelector('#event').textContent"))
  assert p.locator('#wrap .point:visible').count()==(1 if i==0 else 2)
  p.screenshot(path=str(out/(a['name']+'.png')),full_page=True)
 p.evaluate("document.querySelector('[data-mode=revision]').click()")
 assert p.evaluate("document.querySelector('#contact select').selectedIndex")==0
 p.set_viewport_size({'width':850,'height':730})
 for i,a in enumerate(study['studies']):
  for j,row in enumerate(a['rows']):
   for mode,take in row.items():
    result=show(i,j,mode,720)
    assert result[:2]==[720,take['hp']] and result[2].endswith('Recording verified'),(i,j,mode,result)
    print('replay',i,j,mode,result)
 show(1,2,'play',459)
 p.evaluate("document.querySelector('#contact #play').click()")
 p.wait_for_function("window.__mojBrawl.room.s.f>469")
 p.evaluate("document.querySelector('#contact #play').click()")
 show(1,2,'play',459)
 p.evaluate("document.querySelector('#contact #take').click()")
 p.keyboard.down('d')
 p.wait_for_function('window.__mojBrawl.room.s.f>494')
 p.keyboard.up('d')
 p.evaluate("document.querySelector('#contact #take').click()")
 assert p.evaluate('window.__mojBrawl.room.s.f')==0
 p.evaluate("document.querySelector('#contact #take').click()")
 p.keyboard.down('k')
 p.wait_for_function("window.__mojBrawl.room.s.bodies[0].mv==='chain.1'")
 p.keyboard.up('k')
 print('live attack received')
 p.set_viewport_size({'width':390,'height':844})
 assert p.evaluate('document.body.scrollWidth<=390')
 assert not errors,errors
 b.close()
