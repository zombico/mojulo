"""Open exported pages in a new offline browser outside the studio. Test an actual view control."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from hashlib import sha256
from PIL import Image
import io, json, os, sys

base=Path(sys.argv[1]).resolve()
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ['MOJULO_CHROMIUM'],
        args=['--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for group in sys.argv[2:]:
        root=base/group
        for file in sorted((root/'logs').glob('*/page-*.html')):
            ctx=browser.new_context(offline=True,service_workers='block',viewport=dict(width=1280,height=720),device_scale_factor=0.75)
            tab=ctx.new_page()
            remote,errors=[],[]
            uri=file.as_uri()
            tab.on('pageerror',lambda e: errors.append(str(e)))
            tab.on('request',lambda r:remote.append(r.url[:100]) if not r.url.startswith(('data:','blob:')) and r.url!=uri else None)
            tab.on('websocket',lambda w:remote.append(w.url[:100]))
            tab.goto(uri)
            toggle=tab.get_by_role('button',name='wireframe',exact=True)
            toggle.wait_for()
            def pixels():
                tab.evaluate('()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))))')
                return Image.open(io.BytesIO(tab.screenshot())).convert('RGB')
            initial=pixels()
            toggle.click()
            changed=pixels()
            assert initial.size==(960,540) and changed.tobytes()!=initial.tobytes()
            assert not remote and not errors,(remote,errors)
            title=tab.title()
            assert title in ('Archive','Working')
            r,g,b=initial.getpixel((490,150))
            assert (r>150 and r>2*b) if title=='Archive' else (b>150 and b>2*r)
            data=dict(title=title,html=sha256(file.read_bytes()).hexdigest(),browser=browser.version,
                      signalSample=[r,g,b],wireframeChanged=True,external=remote,errors=errors)
            print(group,file.name,data,flush=True)
            file.with_suffix('.check.json').write_text(json.dumps(data,indent=2))
            ctx.close()
    browser.close()
