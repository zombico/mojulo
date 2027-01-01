"""Check the comparison controls and isolation of all twelve slots offline."""
import os,sys
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
    page=browser.new_page(offline=True,viewport={'width':1440,'height':960})
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('request',lambda req:errors.append(req.url) if req.url.startswith('http') else None)
    page.set_default_timeout(6000)
    page.goto(Path(sys.argv[1]).resolve().as_uri())
    def ready():
        for k in ('a','b'):
            content=page.frame_locator(f'#{k} iframe')
            content.locator('body').filter(has_text='Switchyard' if not (k=='a' and turn==1 and replay) else 'REPLAY STOPPED').first.wait_for(state='attached')
    for turn in (1,2,3):
        for replay in (False,True):
            if not replay:
                page.select_option('#turn',str(turn))
            else:
                page.click('#replay')
            page.wait_for_timeout(250)
            ready()
            page.click('#audit')
            assert page.locator('#evidence table').count()==2
            assert page.locator('#evidence').is_visible()
            assert '2026-0'+str(turn+5+replay) in page.locator('#evidence').inner_text()
            page.click('#audit')
            print(turn,replay,page.locator('#pair .label').all_inner_texts())
    page.select_option('#turn','3')
    for width in (1440,390):
        page.set_viewport_size({'width':width,'height':900})
        for mode in ('a','b','both'):
            page.locator('[data-show="'+mode+'"]').click()
            for k in 'ab':
                assert page.locator('#'+k).is_visible()==(mode in (k,'both'))
        assert page.evaluate('document.documentElement.scrollWidth')==width
        page.screenshot(path='/tmp/si03-view-'+str(width)+'.png')
    assert not errors,errors
    browser.close()
