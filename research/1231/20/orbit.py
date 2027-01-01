"""An unscored change of viewpoint. Drive the exported orbit control with one drag."""
from pathlib import Path
import os,sys,json,hashlib
from PIL import Image
from playwright.sync_api import sync_playwright
root=Path(sys.argv[1]).resolve()
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.environ['MOJULO_CHROMIUM'],args=['--disable-dev-shm-usage',
      '--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-watchdog'])
    view=sys.argv[2]
    assert view in ('orbit','reverse')
    x,y=(120,840) if view=='orbit' else (840,120)
    for label in sys.argv[3:]:
        folder=root/'check'/label
        result=json.loads((folder/'receipt.json').read_text())
        page=folder/'world.html'
        assert hashlib.sha256(page.read_bytes()).hexdigest()==result['html']
        uri=page.as_uri()+'?t=500&hud=0'
        p=b.new_page(viewport=dict(width=1120,height=780),offline=True,service_workers='block')
        errors=[]
        p.set_default_timeout(180000)
        p.on('pageerror',lambda e:errors.append(str(e)[:160]))
        p.on('request',lambda r:errors.append(r.url[:120]) if r.url!=uri and not r.url.startswith(('data:','blob:')) else None)
        p.on('websocket',lambda w:errors.append(w.url[:120]))
        p.add_init_script('window.__mojClock=500')
        p.goto(uri,wait_until='load')
        p.wait_for_function('window.__mojFlames?.n>0')
        tick='()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))'
        p.evaluate(tick)
        p.mouse.move(x,390)
        p.mouse.down()
        p.mouse.move(y,390,steps=1)
        p.mouse.up()
        p.evaluate(tick)
        p.screenshot(path=folder/(view+'.png'))
        rgb=Image.open(folder/(view+'.png')).convert('RGB')
        digest=hashlib.sha256(rgb.tobytes()).hexdigest()
        assert not errors and digest not in result['views'].values()
        print(label,digest,flush=True)
        (folder/(view+'.json')).write_text(json.dumps(dict(rgb=digest,errors=errors,drag=[[x,390],[y,390]])))
        p.close()
    b.close()
