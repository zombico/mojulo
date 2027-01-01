"""Play the exact static export over loopback. Send only movement inputs to its pilot."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from functools import partial
from threading import Thread
import os,json,sys
root=Path(sys.argv[1]).resolve()
game=next(root.glob('game/state/data/outcomes/*/game.html')).parent
recipe=json.loads(next((game/'recipe').glob('*-level-*.json')).read_text())
items,_,exit=recipe['game']['mechanics']
route=[p['at'] for p in items['pickups']]+[exit['at']]
if '--skip' in sys.argv:route=[exit['at']]
prefix='skip' if '--skip' in sys.argv else 'play'
server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=game))
Thread(target=server.serve_forever,daemon=True).start()
url='http://127.0.0.1:'+str(server.server_port)+'/'
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.environ['MOJULO_CHROMIUM'],args=['--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-watchdog'])
    p=b.new_page(viewport=dict(width=720,height=460))
    p.set_default_timeout(100000)
    errors=[]
    p.on('pageerror',lambda e:(print('error',str(e)[:140],flush=True),errors.append(str(e)[:140])))
    p.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url) or not r.request.url.startswith('http') else r.abort())
    p.on('console',lambda msg:print(msg.text[:130],flush=True) if msg.type=='error' else None)
    p.add_init_script("window.addEventListener('message',e=>{if(e.data?.moj==='game-outcome') window.receipt=e.data.envelope})")
    p.goto(url+'game.html')
    print('open',p.locator('body').inner_text()[:145],flush=True)
    p.get_by_role('button',name='play',exact=True).first.click()
    p.wait_for_function("Array.from(document.querySelectorAll('iframe')).some(e=>e.src.includes('level'))")
    f=next(f for f in p.frames if 'level' in f.url)
    f.wait_for_function('!!(window.__mojCtrl && window.__mojGame)')
    wait='()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true)))))'
    f.evaluate(wait)
    p.screenshot(path=root/(prefix+'0.png'))
    print('start',f.locator('body').inner_text()[:140],flush=True)
    trace=[]
    for i,dest in enumerate(route):
        response=f.evaluate("""([x,y])=>{
          const c=window.__mojCtrl,t=c.world.entities.find(e=>e.id==='player').transform
          for(let n=0;n<=600;n++){
            const dx=x-t.pos[0],dy=y-t.pos[1],a=Math.atan2(dy,dx)-t.heading
            const diff=Math.atan2(Math.sin(a),Math.cos(a))
            if(n===600||Math.hypot(dx,dy)<.44)return {n,pos:t.pos.slice(),distance:Math.hypot(dx,dy)}
            c.step(1/30,{turn:Math.max(-1,Math.min(1,-diff*6)),forward:Math.abs(diff)<.35?1:0})
          }
        }""",dest)
        print('waypoint',i,response,flush=True)
        trace.append(response)
        if i<len(route)-1:
            f.evaluate(wait)
            print(f.locator('body').inner_text()[:120],flush=True)
            if i==1:p.screenshot(path=root/(prefix+'1.png'))
    try:p.wait_for_function('!!window.receipt',timeout=14000)
    except Exception:print('no outcome',flush=True)
    p.wait_for_timeout(1700)
    text=p.locator('body').inner_text()
    receipt=p.evaluate('window.receipt')
    p.screenshot(path=root/(prefix+'2.png'))
    print(text[:200],str(receipt)[:420],flush=True)
    (root/(prefix+'.json')).write_text(json.dumps(dict(trace=trace,receipt=receipt,text=text[:300],errors=errors),indent=2))
    b.close()
server.shutdown()
