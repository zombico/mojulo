"""Verify a second viewpoint using the walk control and ordinary movement events."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys,os,json
root=Path(sys.argv[1]).resolve()
page=next(root.glob('architecture/state/data/outcomes/*/world.html'))
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.environ['MOJULO_CHROMIUM'],args=['--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-watchdog'])
    p=b.new_page(viewport=dict(width=720,height=500),offline=True)
    p.set_default_timeout(110000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)[:130]))
    p.goto(page.as_uri(),wait_until="domcontentloaded")
    print("loaded",flush=True)
    p.get_by_role('button',name='walk',exact=True).click(force=True)
    p.wait_for_function("document.pointerLockElement!=null")
    p.evaluate("""async()=>{
      const tick=()=>new Promise(r=>requestAnimationFrame(r))
      for(const code of ['KeyW','KeyD'])window.dispatchEvent(new KeyboardEvent('keydown',{code,bubbles:true}))
      let t=await tick(),sum=0
      while(sum<.27){let u=await tick();sum+=Math.min(.05,(u-t)/1000);t=u}
      for(const code of ['KeyW','KeyD'])window.dispatchEvent(new KeyboardEvent('keyup',{code,bubbles:true}))
      await tick()
    }""")
    p.screenshot(path=root/'walk.png')
    p.evaluate("""async()=>{
      document.dispatchEvent(new MouseEvent('mousemove',{movementX:-178,movementY:110,bubbles:true}))
      await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
    }""")
    p.screenshot(path=root/'turn.png')
    print(errors,flush=True)
    assert not errors
    b.close()
