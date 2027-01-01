"""Fallback for a slow offline GPU. Step the browser's frame clock, preserving the page."""
import hashlib, os, json, sys
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(sys.argv[1]).resolve()
assert (root/'done').exists()
path=root/'logs/3/page-5.html'
out=root/'operator/3-5'
out.mkdir(parents=True,exist_ok=True)
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
assert sha(path)==json.loads((root/'observations.json').read_text())['visits']['3']['calls'][4]['page']
result=dict(page=sha(path),mode='river',operatorOnly=True,viewport=dict(width=1120,height=780),scale=.375,
            clock='Playwright paused clock, stepped manually',requests=[],errors=[],frames={})
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('MOJULO_CHROMIUM','/tmp/chromium'),
        args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader',
              '--disable-dev-shm-usage','--ignore-gpu-blocklist','--disable-gpu-watchdog'])
    ctx=browser.new_context(viewport=result['viewport'],device_scale_factor=result['scale'],offline=True)
    p=ctx.new_page()
    p.on('pageerror',lambda e:result['errors'].append(str(e)[:160]))
    p.on('request',lambda r:result['requests'].append(r.url[:90]) if r.url.startswith('http') else None)
    p.set_default_timeout(360000)
    p.clock.install(time=1700000000)
    p.clock.pause_at(1700000005)
    p.goto(path.as_uri(),wait_until='domcontentloaded')
    print('loaded',p.locator('canvas').count(),flush=True)
    assert p.locator('canvas').count()>0
    def capture(label,ms):
        p.clock.fast_forward(ms)
        print('advanced',label,flush=True)
        f=out/(label+'.png')
        p.screenshot(path=str(f))
        result['frames'][label]=sha(f)
        assert not result['requests'] and not result['errors'],result
        (out/'audit.json').write_text(json.dumps(result,indent=2)+'\n')
        print(label,f.stat().st_size,flush=True)
    capture('open',50)
    p.get_by_role('button',name='river',exact=True).dispatch_event('click',timeout=10000)
    capture('river',1500)
    ctx.close()
    browser.close()
