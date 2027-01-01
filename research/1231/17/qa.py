"""Offline report interactions and layout at desktop and phone widths."""
from playwright.sync_api import sync_playwright
import sys,os
from pathlib import Path
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.environ['MOJULO_CHROMIUM'],args=['--disable-dev-shm-usage'])
    for width in [1230,375]:
        p=b.new_page(viewport={'width':width,'height':910},offline=True)
        errors=[]
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.goto(Path(sys.argv[1]).resolve().as_uri())
        for i in (1,2,3,0):
            p.locator('nav button').nth(i).click()
            if i in [1,2]:
                assert p.locator('#replay').is_enabled()
                digest=p.locator('#hash').inner_text()
                p.locator('#replay').click()
                assert p.locator('#mode').inner_text()=='Reopened run'
                assert p.locator('#hash').inner_text()==digest
            p.locator('#shot').evaluate('el=>el.decode()')
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
        for i,name in enumerate(['face','body','sword']):
            p.locator('.mark').nth(i).click()
            assert name in p.locator('#trace').inner_text()
        assert not errors
        if len(sys.argv)>2:p.screenshot(path=str(Path(sys.argv[2])/('proof-'+str(width)+'.png')))
        p.close()
        print(width,'passed')
    b.close()
