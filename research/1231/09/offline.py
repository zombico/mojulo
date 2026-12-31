"""Exercise the files exported by the installed candidate with networking off."""
from pathlib import Path
import json
import os
import sys
from playwright.sync_api import sync_playwright
from PIL import Image, ImageChops

out = Path(sys.argv[1]).resolve()
rooms = out/'rooms'
errors = []
results = {}


def launch(view=None):
    browser = pw.chromium.launch(executable_path=os.environ['MOJULO_CHROMIUM'],
        args=['--disable-dev-shm-usage','--num-raster-threads=1','--use-gl=angle',
              '--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist',
              '--disable-gpu-watchdog'])
    page = browser.new_page(viewport=dict(width=view['width'],height=view['height']) if view else dict(width=840,height=585),
                            device_scale_factor=view.get('deviceScaleFactor',1) if view else 1,offline=True)
    page.set_default_timeout(135000)
    page.on('pageerror',lambda e:errors.append(str(e)[:240]))
    page.on('request',lambda r:errors.append(r.url[:100]) if r.url.startswith('http') else None)
    return browser,page


def shot(label):
    file = out/(label+'.png')
    page.screenshot(path=str(file))
    image = Image.open(file).convert('RGB')
    assert image.getcolors(128) is None, label
    return image


def difference(a,b):
    r,g,b = ImageChops.difference(a,b).split()
    return sum(ImageChops.lighter(ImageChops.lighter(r,g),b).histogram()[13:])


def state(tick,mode):
    active = page.locator('body:not(.busy) section[data-motion][data-mode="'+mode+'"]')
    active.wait_for()
    receipt = json.loads(active.get_attribute('data-motion'))
    assert receipt['index']==tick*6 and len(receipt['actors'])==2
    print(mode, tick, receipt["bytes"],flush=True)
    return receipt


def poses(receipt):
    # Upload bytes describe work on a turn, not the actor's pose.
    return [{k:v for k,v in actor.items() if k!='bytes'} for actor in receipt['actors']]


def commit():
    assert not errors, errors
    (out/'offline.json').write_text(json.dumps(dict(results,errors=errors),indent=2)+'\n')


with sync_playwright() as pw:
    if 'workshop' in sys.argv:
        for slot in ['7','10']:
            reply = (out/'trial/logs'/slot/'reply-6').read_text()
            view = json.JSONDecoder().raw_decode(reply.lstrip())[0]['observation']['viewport']
            b,page = launch(view)
            try:
                page.goto((out/'trial/logs'/slot/'page-6.html').as_uri())
                page.wait_for_selector('canvas')
                page.evaluate('new Promise(f=>requestAnimationFrame(()=>requestAnimationFrame(f)))')
                image = shot('offline-'+slot)
                ref = Image.open(out/'trial/logs'/slot/'frame-6.png').convert('RGB')
                assert image.size==ref.size
                results[slot] = dict(offline=True,viewport=view,over12=difference(image,ref))
                print(slot,results[slot],flush=True)
            finally:
                b.close()
            commit()
    else:
        results=json.loads((out/'offline.json').read_text()) if (out/'offline.json').exists() else {}
    if 'player' in sys.argv:
        b,page=launch()
        page.goto((rooms/'player.html').as_uri())
        start = state(0,'initiate')
        frame = page.frames[-1]
        page.get_by_role('button',name='Wait one turn',exact=True).evaluate('b=>b.click()')
        moved = state(1,'motion')
        assert poses(moved)!=poses(start) and moved['bytes']>0
        page.locator('[aria-label="Lighting"]').select_option(index=3,force=True)
        lit = state(1,'relight')
        assert page.frames[-1]==frame and lit['bytes']==0
        assert poses(lit)==poses(moved)
        with page.expect_download() as download:
            page.evaluate("document.getElementById('html').click()")
        download.value.save_as(rooms/'saved.html')
        b.close()
        b,page=launch()
        page.goto((rooms/'saved.html').as_uri())
        restored=state(1,'initiate')
        assert poses(restored)==poses(moved)
        assert page.evaluate('mojuloFile.checkpoint.definition.recipes.Quay.manifest.lights[0].color')=='#428fff'
        b.close()
        results['player'] = dict(actors=[a['id'] for a in moved['actors']],tick=1,
            samples=moved['samples'],shared=moved['shared'],blueReopened=True,moveBytes=moved['bytes'],relightBytes=lit['bytes'])
        print(results['player'],flush=True)
        commit()
