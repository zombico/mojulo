"""Run on transport.py output. Check player input and saved replay data offline."""
import json
from pathlib import Path
import sys

from playwright.sync_api import sync_playwright


def cell(page, name):
    poly = page.locator('#plan polygon[data-cell]').filter(has=page.locator('title', has_text=name))
    box = poly.first.bounding_box()
    page.mouse.click(box['x']+box['width']/2, box['y']+box['height']/2)
    page.wait_for_timeout(200)


def snapshot(page):
    with page.expect_download() as download:
        page.click('#save')
    return download.value.path().read_bytes()


out = Path(sys.argv[1]).resolve()
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=sys.argv[2], args=['--disable-dev-shm-usage'])
    p = browser.new_page(viewport={'width':1240,'height':850})
    p.set_default_timeout(8000)
    errors = []
    p.context.set_offline(True)
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.goto((out/'Battle-City-Track.html').as_uri())
    assert '14 ms' in p.text_content('#title')
    p.click('#decide')
    assert 'Last 2 m' in p.text_content('#stamp')
    p.screenshot(path=out/'finish.png')
    p.click('#try')
    assert '15.415 s' in p.text_content('#rows')
    p.click('#stride')
    p.click('#try')
    assert '14.298 s' in p.text_content('#rows')
    assert '1117 ms better' in p.text_content('#change')
    recorded = snapshot(p)
    assert len(json.loads(recorded)['pads']) > 1
    p.click('#light')
    p.click('#decide')
    assert snapshot(p) == recorded
    p.click('#early')
    p.click('#try')
    assert 'before the gun' in p.text_content('#note')
    for event, reason in [('longJump','Foul'),('hurdles','clipped 10')]:
        p.click('#'+event)
        p.locator('#takeoff').press('Home')
        p.click('#try')
        assert reason in p.text_content('#note'), p.text_content('#note')
        assert 'verified' in p.text_content('#verify')
    p.set_viewport_size({'width':390,'height':780})
    assert p.evaluate('document.documentElement.scrollWidth') == 390
    p.set_viewport_size({'width':1240,'height':850})
    p.goto((out/'Ember-Pass-Practice.html').as_uri())
    p.wait_for_timeout(1700)
    log = 'window.__tableUi.t.log.map(x=>x.text)'
    start = p.evaluate(log)
    assert len(start) == 4, start
    p.screenshot(path=out/'decision.png')
    cell(p,'D3')
    cell(p,'D4')
    p.get_by_text('Retry D3-D4',exact=False).first.wait_for()
    p.wait_for_timeout(650)
    p.screenshot(path=out/'mate.png')
    assert 'You win' in p.inner_text('body')
    p.get_by_text('Retry D3-D4',exact=False).first.click()
    p.wait_for_timeout(500)
    assert p.evaluate(log) == start
    cell(p,'D3')
    cell(p,'C3')
    p.wait_for_function('window.__tableUi.t.log.length===6')
    assert 'B3xB1' in p.evaluate(log)[-1]
    p.keyboard.press('u')
    p.wait_for_timeout(450)
    assert p.evaluate(log) == start
    p.goto((out/'Results.html').as_uri())
    p.evaluate('document.fonts.ready')
    p.pdf(path=out/'Track-Results.pdf', format='Letter', prefer_css_page_size=True, print_background=True)
    assert not errors, errors
    browser.close()
    print('PASS · offline timing, identical replay after relighting, foul, ten clips, mate, retry, alternative and undo')
