"""Offline replay smoke test. Arguments are the HTML path, Chromium path and optional contact sheet output."""
from pathlib import Path
import sys,json
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=sys.argv[2])
    a=b.new_page(viewport={'width':1340,'height':970})
    a.context.set_offline(True)
    a.set_default_timeout(20000)
    errors=[]
    a.on('pageerror',lambda err:errors.append(str(err)))
    link=Path(sys.argv[1]).resolve().as_uri()
    if len(sys.argv)>3:
        a.goto(link+'#sheet')
        assert a.locator('#matrix canvas').count()==12
        a.screenshot(path=sys.argv[3],type='jpeg',quality=94,full_page=True)
        a.goto('about:blank')
    a.goto(link)
    for j in range(3):
        a.locator('#jobs button').nth(j).click()
        for k in range(4):
            a.locator('#phase button').nth(k).click()
            assert a.text_content('#total')==('6 / 9' if k==1 else '9 / 9')
            for i in range(3):
                a.locator('article button').nth(i).click()
                assert a.text_content('#name')==a.locator('article h3').nth(i).text_content()
                a.locator('#tick').evaluate('el=>{el.value=0;el.oninput()}')
                assert a.text_content('#command')=='Initial state'
    a.click('#play')
    a.wait_for_timeout(600)
    assert a.text_content('#command')!='Initial state'
    for x in ['notes','guide','commands','meter']:
        a.click('#'+x)
        assert a.text_content('#text')
        a.click('#close')
    a.focus('#body1')
    a.keyboard.press('ArrowRight')
    a.click('#spread')
    a.click('#reset')
    with a.expect_download() as dl: a.click('#export')
    data=json.load(open(dl.value.path()))
    assert len(data['all'])==6 and all(t['pass'] for t in data['diagnostic'])
    a.set_viewport_size({'width':375,'height':830})
    for j in range(3):
        a.locator('#jobs button').nth(j).click()
        assert a.evaluate('document.documentElement.scrollWidth')<=375
    assert not errors,errors
    print('Offline viewer · all 36 selections, logs, playback, controls, export and mobile width passed.')
    b.close()
