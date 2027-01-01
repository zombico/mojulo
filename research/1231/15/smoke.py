from pathlib import Path
from playwright.sync_api import sync_playwright
import os,json,sys
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.environ['MOJULO_CHROMIUM'],args=['--disable-dev-shm-usage','--num-raster-threads=1','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-watchdog'])
    p=b.new_page(viewport=dict(width=840,height=585),offline=True)
    p.set_default_timeout(150000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)[:140]))
    p.on('request',lambda r:errors.append(r.url[:100]) if r.url.startswith('http') else None)
    p.goto(Path(sys.argv[1]).resolve().as_uri())
    def status():
        r=p.locator('body:not(.busy) section[data-motion]')
        r.wait_for()
        data=json.loads(r.get_attribute('data-motion'))
        print(r.get_attribute('data-mode'),data['index'],data['bytes'],data.get('shared'),flush=True)
        return data
    assert status()['index']==0
    p.get_by_role('button',name='Wait one turn',exact=True).evaluate('b=>b.click()')
    a=status()
    assert a['index']==6 and a['bytes']==10561536
    p.locator('[aria-label="Lighting"]').select_option(index=1,force=True)
    c=status()
    assert c['bytes']==0 and all(actor['bytes']==0 for actor in c['actors'])
    def poses(receipt):
        return [{k:v for k,v in actor.items() if k!='bytes'} for actor in receipt['actors']]
    assert poses(a)==poses(c)
    assert not errors,errors
    print('PASS untouched offline player, live callbacks')
    b.close()
