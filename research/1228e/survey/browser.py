"""Run from the E06 verifier's fresh calibration directory. Real player, controlled frame delivery."""
import json
import os
import subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright

studio = (Path(__file__).resolve().parents[2] / '1228b/studio.mjs').as_uri()
html = subprocess.check_output([os.environ.get('MOJULO_NODE', 'node'), '--input-type=module', '-e',
    f'import {{build}} from {json.dumps(studio)}; process.stdout.write(build())'], text=True)
launch = json.loads(Path('calibration.json').read_text())['launch']
slot = '<script type="application/json" id="mojulo-visit-data">'
assert html.count(slot) == 1
data = dict(kind='mojulo.visit/1', game='mojulo-survey', version=1, generation=1, visit=launch)
Path('launch.html').write_text(html.replace(slot, slot + json.dumps(data).replace('<', r'\u003c')))

# Keep input, browser frame delivery and time under separate control.
driver = """
let wall=1000, next
performance.now=()=>wall
window.requestAnimationFrame=fn=>{next=fn;return 1}
window.drawAt=t=>{wall=probe.timing().origin+t*1000/60;next(wall)}
window.keyAt=(code,t,down=true)=>{
 const e=new KeyboardEvent(down?'keydown':'keyup',{code,bubbles:true})
 Object.defineProperty(e,'timeStamp',{value:probe.timing().origin+t*1000/60})
 document.body.dispatchEvent(e)
}
"""
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.getenv('CHROME') or None,
        args=['--disable-dev-shm-usage', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    print('Offline Chromium', browser.version, 'WebGL 2, software rendering, scheduled events')
    errors = []
    def open_visit(name, generation):
        page = browser.new_page(offline=True, viewport=dict(width=480, height=270), accept_downloads=True)
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.add_init_script(driver)
        page.goto(Path(name).resolve().as_uri() + '?verify&gl&fast')
        page.wait_for_function('window.ready === true', polling=100)
        assert page.evaluate('MojuloVisit.generation') == generation
        assert page.evaluate('probe.timing().tick===0 && !probe.controls().boost')
        before = page.evaluate('MojuloVisit.snapshot()')
        page.evaluate("keyAt('KeyD',1); drawAt(90)")
        assert page.evaluate('MojuloVisit.snapshot()') == before
        page.evaluate("probe.limit(0); probe.pause()")
        return page

    page = open_visit('launch.html', 1)
    page.evaluate("drawAt(7.5); drawAt(15); drawAt(20); keyAt('ShiftLeft',20)")
    assert page.evaluate('probe.timing().tick===20 && probe.timing().pending>0')
    with page.expect_download() as download:
        page.evaluate('MojuloVisit.download()')
    download.value.save_as('return.html')
    left = page.evaluate('MojuloVisit.snapshot()')
    page.close()
    assert left['state']['run']['shells']
    for delay, expected in [(28, 100), (29, 47)]:
        page = open_visit('return.html', 2)
        assert page.evaluate('MojuloVisit.snapshot()') == left
        page.evaluate("drawAt(4.5); drawAt(7)")
        assert page.evaluate('!probe.controls().boost && probe.controls().x===0')
        page.evaluate("""t=>{
         keyAt('KeyD',t); keyAt('ShiftLeft',t)
         for(const frame of [11.25,19,27.1,34,37])drawAt(frame)
        }""", delay - 20)
        assert page.evaluate('probe.timing().tick===37 && probe.timing().late===0')
        assert page.evaluate('probe.run().hp') == expected
        print('Paused Visit, boost at', delay, 'hull', expected)
        page.close()
    page = open_visit('launch.html', 1)
    page.evaluate("keyAt('KeyD',0.5); keyAt('KeyD',1.5,false); drawAt(4.25)")
    assert page.evaluate('probe.run().v.length()>0 && probe.controls().x===0')
    page.evaluate("keyAt('KeyA',2); drawAt(5)")
    assert page.evaluate('probe.timing().late===1 && probe.controls().x===-1')
    page.evaluate("window.dispatchEvent(new Event('blur')); drawAt(90)")
    assert page.evaluate('probe.timing().tick===0 && probe.controls().x===0')
    assert not errors, errors
    print('Tap between draws, late key and blur passed')
    browser.close()
