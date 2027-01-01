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
 p.goto((out/'Market-Street-Crowds.html').as_uri())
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
 show(1,0,'play',0)
 p.evaluate("document.querySelector('#impact').click()")
 p.wait_for_function("document.querySelector('#contact output').textContent.includes('058')")
 assert p.locator('#wrap .point:visible').count()==2
 print('double',p.evaluate("document.querySelector('#event').textContent"))
 p.screenshot(path=str(out/'crowd.png'),full_page=True)
 p.keyboard.press('ArrowRight')
 p.wait_for_function("window.__mojBrawl.room.s.f===59")
 assert p.evaluate("window.__mojBrawl.room.mind.order.switched")==58
 show(2,0,'play',386)
 p.screenshot(path=str(out/'heavy.png'),full_page=True)
 p.evaluate("document.querySelector('[data-mode=fixed]').click()")
 assert p.evaluate('window.__mojBrawl.room.s.f')==386
 for i,a in enumerate(study['studies']):
  for j,row in enumerate(a['rows']):
   result=p.evaluate("""([i,j])=>{
    const root=document.getElementById('contact'),q=s=>root.querySelector(s),sel=q('select')
    const seek=n=>{const s=q('input');s.value=n;s.dispatchEvent(new Event('input'))}
    seek(0);q('nav').children[i].click()
    sel.selectedIndex=j;sel.dispatchEvent(new Event('change'))
    return [...root.querySelectorAll('[data-mode]')].map(b=>{
      seek(0);b.click();seek(720)
      const r=window.__mojBrawl
      return [b.dataset.mode,r.room.s.f,r.room.s.bodies.map(p=>Math.max(0,p.hp)),r.replayHash]
    })
   }""",[i,j])
   assert len(result)==6
   for mode,t,hp,h in result:
    assert [t,hp,h]==[720,row[mode]['hp'],row[mode]['hash']],(i,j,mode,t,hp,h)
   print('replay',i,j,'all six modes')
 p.set_viewport_size({'width':790,'height':730})
 show(1,1,'play',351)
 p.evaluate("document.querySelector('#contact #play').click()")
 p.wait_for_function("window.__mojBrawl.room.s.f>361")
 p.evaluate("document.querySelector('#contact #play').click()")
 show(1,1,'play',351)
 p.evaluate("document.querySelector('#contact #take').click()")
 p.keyboard.down('d')
 p.wait_for_function('window.__mojBrawl.room.s.f>386')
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
