"""Use ordinary visible buttons in a fresh browser, without instrumentation of time or camera."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import os,sys
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.environ['MOJULO_CHROMIUM'],
      args=['--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-watchdog'])
    p=b.new_page(viewport=dict(width=1280,height=900),offline=True)
    p.set_default_timeout(95000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('request',lambda r:errors.append(r.url[:80]) if r.url.startswith('http') else None)
    p.goto(Path(sys.argv[1]).resolve().as_uri())
    for i,label in enumerate([None,'Learn signals from Ren','Wait one turn','Wait one turn']):
        if label:p.get_by_role('button',name=label,exact=True).click()
        p.wait_for_function("""i=>{
          const s=document.querySelector('body:not(.busy) section[data-motion]')
          return s&&JSON.parse(s.dataset.motion).index===i
        }""",arg=4*i)
        print('visible',i,label,flush=True)
    assert not errors
    b.close()
