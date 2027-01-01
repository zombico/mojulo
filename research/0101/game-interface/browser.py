"""Drive the packed MCP pages offline using keys, pointer, touch and a synthetic pad."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import re
import sys

out = Path(sys.argv[1]).resolve()
errors = []


def snapshot(p):
    with p.expect_download() as d:
        p.click('#save')
    return d.value.path().read_bytes()


def pad(p, button):
    p.evaluate('i => window.fakePad.buttons[i].pressed=true',button)
    p.wait_for_timeout(220)
    p.evaluate('i => window.fakePad.buttons[i].pressed=false',button)
    p.wait_for_timeout(220)


def visible(p, screen):
    p.wait_for_selector('#review .mana-screen[data-key='+screen+']')
    p.wait_for_timeout(450)
    assert p.locator('#review .mana-screen').count() == 1
    assert p.evaluate("document.querySelector('main').inert")
    boxes = p.locator('#review .mana-row,#review .mana-button').evaluate_all(
        'els=>els.map(e=>e.getBoundingClientRect().toJSON())')
    assert boxes and all(r['top']>=0 and r['bottom']<=p.viewport_size['height']+1 and
                         r['left']>=0 and r['right']<=p.viewport_size['width']+1 for r in boxes), boxes


with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=sys.argv[2],args=['--disable-dev-shm-usage'])
    def page(file,w,h,touch=False):
        p=browser.new_page(viewport={'width':w,'height':h},has_touch=touch,reduced_motion='reduce' if touch else 'no-preference')
        p.context.set_offline(True)
        p.set_default_timeout(6000)
        p.on('pageerror',lambda e: errors.append(str(e)))
        p.add_init_script("""window.fakePad={id:'Xbox',index:0,connected:true,axes:[0,0,0,0],
          buttons:Array.from({length:18},()=>({pressed:false,value:0}))};
          window.polls=0;window.__mojReadPads=()=>{window.polls++;return [window.fakePad]}""")
        p.goto((out/file).as_uri())
        return p
    p=page('Interface.html',1280,720)
    p.keyboard.press('ArrowDown')
    p.keyboard.press('Enter')
    assert 'open:party' in p.inner_text('#events'),p.inner_text('#events')
    p.close()
    p=page('Battle-City-Track.html',1280,760)
    before=snapshot(p)
    assert p.evaluate('window.polls')==0
    assert p.locator('#review .mana-root').count()==0
    p.click('#openReview')
    visible(p,'results')
    p.screenshot(path=out/'results.png')
    assert p.inner_text('#review').count('15.066')==2
    pad(p,13)
    pad(p,13)
    pad(p,0)
    assert 'Couloir 3' in p.inner_text('#review'),p.inner_text('#review')
    assert '15,052' in p.inner_text('#review')
    p.keyboard.press('ArrowUp')
    p.keyboard.press('ArrowUp')
    p.keyboard.press('Enter')
    visible(p,'tape')
    p.keyboard.press('Enter')
    frame=lambda: int(re.search(r'Image (\d+)',p.inner_text('#review'))[1])
    f=frame()
    p.wait_for_timeout(250)
    assert frame()==f
    p.get_by_text('Avancer',exact=True).click()
    p.wait_for_timeout(130)
    assert frame()==f+1
    p.screenshot(path=out/'tape.png')
    p.keyboard.press('Escape')
    visible(p,'results')
    p.get_by_text('Revoir en entier',exact=True).click()
    visible(p,'tape')
    p.get_by_text('Résultats',exact=True).click()
    visible(p,'results')
    p.keyboard.press('Escape')
    assert not p.locator('#review').is_visible()
    assert not p.evaluate("document.querySelector('main').inert")
    count=p.evaluate('window.polls')
    assert before==snapshot(p)
    assert count>0 and p.evaluate('window.polls')==count
    p.click('#openReview')
    visible(p,'results')
    p.keyboard.press('Escape')
    assert not p.locator('#review').is_visible()
    p.close()
    for w,h in [(390,800),(844,390)]:
        p=page('heat8.html',w,h,True)
        p.tap('#openReview')
        visible(p,'results')
        p.get_by_text('Français',exact=True).tap()
        visible(p,'results')
        p.screenshot(path=out/('phone-'+str(w)+'.png'))
        p.get_by_text('Arrivée',exact=False).first.tap()
        visible(p,'tape')
        assert 'Pause' in p.inner_text('#review') and 'Lire' in p.inner_text('#review')
        p.get_by_text('Résultats',exact=True).tap()
        visible(p,'results')
        p.get_by_text('Retour au réglage',exact=True).tap()
        assert not p.locator('#review').is_visible()
        p.close()
    browser.close()
    assert not errors,errors
    print('PASS · live controls, language, focus, 1-frame step, isolated input, unchanged heat, reduced motion and both phone orientations')
