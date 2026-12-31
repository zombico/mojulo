"""A/B/A test of trusted local workshop exports at one shader time. Pages stay untouched."""
import os, sys, json, io, hashlib
from pathlib import Path
from PIL import Image,ImageChops
from playwright.sync_api import sync_playwright

def delta(a,b):
    d = ImageChops.difference(a,b).split()
    peak = ImageChops.lighter(ImageChops.lighter(d[0],d[1]),d[2])
    mask = peak.point(lambda v:255 if v>12 else 0)
    return dict(over12=mask.histogram()[255], bounds=mask.getbbox(), max=peak.getextrema()[1])

root=Path(sys.argv[1]).resolve()
out=Path(sys.argv[2]).resolve()
out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ['MOJULO_CHROMIUM'],
        args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader',
              '--ignore-gpu-blocklist','--disable-gpu-watchdog'])
    def render(n,time,label):
        source=root/f'page-{n}.html'
        result=json.JSONDecoder().raw_decode((root/f'reply-{n}').read_text().lstrip())[0]
        assert hashlib.sha256(source.read_bytes()).hexdigest()==result['observation']['sha256']
        ctx=browser.new_context(viewport=dict(width=1120,height=780),device_scale_factor=.75,offline=True)
        errors=[]
        p=ctx.new_page()
        p.on('pageerror',lambda e:errors.append(str(e)[:100]))
        p.on('request',lambda r:errors.append(r.url[:80]) if r.url.startswith('http') else None)
        p.add_init_script(f'window.__mojClock={time}')
        p.goto(source.as_uri(),timeout=90000)
        p.wait_for_selector('canvas',timeout=60000)
        p.evaluate('() => new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r())))')
        assert p.evaluate('window.__mojClock')==time
        data=p.screenshot(path=str(out/f'{label}.png'),timeout=90000)
        assert not errors,errors
        ctx.close()
        im=Image.open(io.BytesIO(data)).convert('RGB')
        assert im.size==(840,585) and im.getcolors(256) is None
        return im
    a=render(2,500,'amber')
    b=render(4,500,'blue')
    again=render(2,500,'repeat')
    later=render(2,1500,'later')
    browser.close()
    stats=dict(size=a.size,shaderTimeMs=500,repeat=delta(a,again),edit=delta(a,b),oneSecondLater=delta(a,later))
    print(json.dumps(stats,indent=2))
    assert stats['repeat']['over12']==0 and stats['edit']['over12']>0 and stats['oneSecondLater']['over12']>0
