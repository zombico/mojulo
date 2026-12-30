"""Run with Python Playwright, a Chromium executable and one or more room HTML files."""
from pathlib import Path
import hashlib
import json
import sys
from playwright.sync_api import sync_playwright

def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

def probe(browser, k, room):
    observations = []
    for w, h in [(840, 610), (1280, 720)]:
        for method in ('key', 'click'):
            page = browser.new_page(viewport=dict(width=w, height=h))
            page.context.set_offline(True)
            errors = []
            page.on('pageerror', lambda e: errors.append(str(e)[:125]))
            page.add_init_script("window.deltas=[];document.addEventListener('mousemove',e=>{if(deltas.length<10 && (e.movementX||e.movementY)) deltas.push([!!document.pointerLockElement,e.movementX,e.movementY])},true)")
            page.goto(room.resolve().as_uri())
            page.wait_for_timeout(850)
            button = page.get_by_role('button', name='walk', exact=True)
            if button.count() != 1:
                page.close()
                return [dict(error='missing Walk button')]
            if method == 'key':
                button.focus()
                page.keyboard.press('Enter')
            else:
                button.click()
            page.wait_for_timeout(740)
            path = Path(k + str(w) + method + '.png')
            page.screenshot(path=path)
            result = dict(width=w, height=h, input=method, sha=digest(path), mouse=page.evaluate('deltas'), errors=errors)
            if method == 'key':
                page.wait_for_timeout(300)
                idle = hashlib.sha256(page.screenshot()).hexdigest()
                page.keyboard.down('w')
                page.wait_for_timeout(340)
                page.keyboard.up('w')
                page.wait_for_timeout(300)
                result.update(still=idle == result['sha'], moved=hashlib.sha256(page.screenshot()).hexdigest() != idle)
            observations.append(result)
            page.close()
    return observations
if __name__ == '__main__':
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=sys.argv[1], args=['--no-sandbox', '--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader', '--disable-background-networking'])
        for j, file in enumerate(sys.argv[2:], 1):
            k = 'studio' + str(j) + '-'
            out = probe(b, k, Path(file))
            Path(k + '.json').write_text(json.dumps(out, indent=2))
            print(k, len(out), flush=True)
        b.close()
