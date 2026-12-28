"""Offline Low Water checks. Advance by explicit simulation steps between reads."""
from pathlib import Path
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright
import os, subprocess

here=Path(__file__).resolve().parent
with TemporaryDirectory() as tmp, sync_playwright() as pw:
    dest=Path(tmp)/'new'
    subprocess.run(['node',here/'studio.mjs','new',dest],check=True,stdout=subprocess.DEVNULL)
    path=dest/'rev-0001/Low-Water.html'
    for generation in range(2):
        b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=[
            '--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader',
            '--single-process','--in-process-gpu','--no-zygote'])
        try:
            p=b.new_page(viewport={'width':800,'height':542},offline=True,accept_downloads=True)
            errors=[]
            p.on('pageerror',lambda e:errors.append(str(e)[:300]))
            p.on('console',lambda m:errors.append(m.text[:320]) if m.type=='error' else None)
            p.add_init_script('window.requestAnimationFrame=f=>{window.testFrame=f;return 0}')
            p.goto(path.as_uri()+'?verify')
            p.wait_for_function('window.ready',polling=100,timeout=60000)
            assert p.evaluate('MojuloVisit.generation')==generation and not errors,errors
            def snap():return p.evaluate('MojuloVisit.snapshot()')
            if generation==0:
                # Steering is a world input. A light and a page cap are views.
                p.locator('#water').click(position={'x':352,'y':246})
                assert snap()['state']['course'] is not None
                p.locator('#reset').click()
                p.locator('#go').click()
                assert p.evaluate('check.step(100)')=='sailing'
                saved=snap()
                img=p.locator('#water').screenshot()
                assert p.evaluate('check.bakes()')==1
                p.keyboard.press('l')
                assert p.evaluate('check.bakes()')==2
                assert img!=p.locator('#water').screenshot() and saved==snap()
                assert p.evaluate('check.spend(0)')==0
                assert 0<p.evaluate('check.spend(32)')<=32
                assert p.evaluate('check.bakes()')==2 and saved==snap()
                with p.expect_download() as dl:
                    p.locator('#handoff').click()
                path=dest/'reopen.html'
                dl.value.save_as(path)
                assert p.evaluate('check.paused()')
                p.locator('#go').click()
                assert p.evaluate('check.step(100)')=='shoal'
                blocked=snap()
                assert blocked['clock']==167
            else:
                assert saved==snap() and p.evaluate('check.paused()')
                p.locator('#go').click()
                assert p.evaluate('check.step(100)')=='shoal' and snap()==blocked
                p.locator('#tide').evaluate("el=>{el.value=1.3;el.dispatchEvent(new Event('input'))}")
                assert p.evaluate('check.step(220)')=='delivered'
                assert snap()['clock']==359,snap()
                assert p.locator('#status').text_content()=='Post delivered',p.locator('#status').text_content()
                p.locator('#reset').click()
                assert snap()['clock']==0 and snap()['state']['course'] is None
            assert not errors,errors
        finally:b.close()
print('PASS live steering, visible sunlight change, fixed shadow cache and detail choices, offline Visit, same shoal and high-tide delivery')
