"""Exercise the unfrozen player away from the starting view."""
import os, sys
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image,ImageChops
import io
out=Path(sys.argv[1]).resolve()
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.environ['MOJULO_CHROMIUM'],
        args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-gpu-watchdog'])
    p=b.new_page(viewport=dict(width=392,height=844),offline=True)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)[:160]))
    p.goto((out/'demo.html').as_uri(),timeout=90000)
    def ready():
        p.locator('body:not(.busy) #play:not([hidden]) iframe').wait_for(timeout=90000)
    ready()
    f=p.frames[-1]
    assert f.evaluate('window.__mojClock==null')
    def capture(label):
        data=p.screenshot(path=str(out/(label+'.png')),timeout=90000)
        box=p.locator('iframe').bounding_box()
        x,y=box['x'],box['y']
        return Image.open(io.BytesIO(data)).crop((x+4,y+72,x+box['width']-4,y+box['height']-40))
    initial=capture('live')
    f.get_by_role('button',name='fly',exact=True).click(timeout=60000)
    p.keyboard.down('w')
    p.wait_for_timeout(1200)
    p.keyboard.up('w')
    moved=capture('walk')
    assert sum(ImageChops.difference(initial,moved).convert('L').histogram()[20:])>1000
    for i in (1,2,3):
        p.locator('select[aria-label="Lighting"]').select_option(index=i,timeout=60000)
        ready()
        assert f is p.frames[-1] and f.locator('button.on').all_inner_texts().count('fly')==1
        assert p.locator('section[data-mode]').get_attribute('data-mode')=='relight'
    blue=capture('live-blue')
    assert sum(ImageChops.difference(blue,moved).convert('L').histogram()[20:])>1000
    assert not errors,errors
    print('PASS live flight, movement, all three switches and same flight controls')
    b.close()
