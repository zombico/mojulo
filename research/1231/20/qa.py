from pathlib import Path
import json,sys,os
from playwright.sync_api import sync_playwright
root,dest=map(Path,sys.argv[1:])
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.environ['MOJULO_CHROMIUM'],args=['--disable-dev-shm-usage'])
    for width in [1300,390]:
        p=b.new_page(viewport=dict(width=width,height=950),offline=True)
        errors=[]
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.goto((dest/'1231-20-The-Stranger-at-the-Door.html').resolve().as_uri())
        p.screenshot(path=root/f'qa-{width}.png')
        def verify():
            p.evaluate('()=>Promise.all(Array.from(document.images).filter(i=>!i.hidden).map(i=>i.decode()))')
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
            assert not errors
        for n in range(3):
            p.locator('#stage button').nth(n).click()
            for j in range(4):
                p.locator('#view button').nth(j).click()
                verify()
                assert p.locator('#stats td').nth(1).inner_text()==('0' if n<2 else f"{json.loads((root/'results.json').read_text())['edit'][['spawn','far','orbit','reverse'][j]]['changed']:,}")
        p.locator('#toggle').click()
        for btn in p.locator('#view button').all():
            btn.click()
            assert p.is_visible('#extra')
            verify()
        p.locator('summary').click()
        verify()
        with p.expect_download() as file:p.click('#save')
        assert json.loads(file.value.path().read_text())==json.loads((root/'results.json').read_text())
        print(width,'passed',flush=True)
        p.close()
    b.close()
