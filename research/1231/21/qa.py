"""Exercise the standalone page with networking off."""
import sys,os
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ['MOJULO_CHROMIUM'],args=['--disable-dev-shm-usage'])
    file=Path(sys.argv[1]).resolve()
    for width in [1280,360]:
        p=browser.new_page(offline=True,viewport={'width':width,'height':860})
        errors=[]
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.goto(file.as_uri())
        assert p.locator('#frames img').evaluate_all('els=>els.every(e=>e.naturalWidth===1120)')
        for i in range(3):
            p.locator('#task button').nth(i).click()
            assert p.locator('#calls tr').count()==2
            assert p.locator('#quote').inner_text().startswith('Beacon')
            p.locator('#image button').nth(i).click()
            assert p.locator('#frames img:visible').count()==1 and p.locator('#frames img').nth(i).is_visible()
            assert len(p.locator('#count').inner_text())>20
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
        assert not errors
        p.screenshot(path=file.parent/('qa-'+str(width)+'.png'),full_page=True)
        p.close()
    browser.close()
print('All report controls and all frames passed offline at both widths.')
