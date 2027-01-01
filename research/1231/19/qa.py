from playwright.sync_api import sync_playwright
from pathlib import Path
import os,sys,json
file,dest=map(Path,sys.argv[1:])
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.environ['MOJULO_CHROMIUM'],args=['--disable-dev-shm-usage'])
    for w in [1250,390]:
        p=b.new_page(viewport=dict(width=w,height=860),offline=True)
        errors=[]
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.goto(file.resolve().as_uri())
        assert p.locator('#saving').inner_text()=='9.2%'
        p.screenshot(path=dest/f'view-{w}.png')
        for button in p.locator('nav button').all():
            button.click()
            assert button.get_attribute('aria-pressed')=='true'
            p.evaluate('()=>Promise.all([...document.images].map(x=>x.decode()))')
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
        with p.expect_download() as d:p.click('#receipt')
        assert json.loads(d.value.path().read_text())==json.loads((dest/'results.json').read_text())
        assert not errors
        print(w,'passed')
        p.close()
    b.close()
