"""Exercise the self-contained study with Playwright and a local Chromium."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os, sys

with sync_playwright() as w:
    b = w.chromium.launch(executable_path=os.environ.get('CHROMIUM'), args=['--no-sandbox','--no-zygote','--single-process','--disable-gpu','--disable-dev-shm-usage'])
    p = b.new_page(viewport={'width':1280,'height':900},device_scale_factor=0.75)
    p.set_default_timeout(3000)
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.goto(Path(sys.argv[1]).resolve().as_uri())
    p.locator('#C').wait_for()
    if len(sys.argv)>2:
        p.screenshot(path=sys.argv[2])
    def click(*names):
        for k in names:
            p.locator('#'+k).click()
    def read(k):
        return p.locator('#'+k).inner_text()
    initial = read('quote')
    click('C','next')
    assert 'locked' in read('feedback')
    p.locator('#tabs button').nth(1).click()
    click('hold3')
    assert '90 / 100' in read('beats')
    p.select_option('#change', 'early')
    assert read('title')=='“Commander?”' and 'Sealed' in read('marks')
    click('next')
    joined = read('quote')
    assert joined!=initial and 'Available' in read('marks')
    click('next','hold3')
    assert 'Parry' in read('beats')
    click('hold30')
    assert 'Block' in read('beats')
    click('next','B','B')
    assert '12 / 20' in read('health')
    click('P','D')
    assert '20 / 20' in read('health')
    click('next')
    assert 'Held' in read('marks') and read('quote')!=joined
    print(initial,joined,read('quote'))
    click('reset')
    p.select_option('#change','ruins')
    p.set_viewport_size({'width':390,'height':844})
    for k in ('A','C','B','next','next','hold3','next'):
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'), k
        click(k)
    assert 'Available' in read('marks')
    assert not errors, errors
    print('Desktop and mobile checks passed.')
    b.close()
