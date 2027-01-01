"""Check every recorded comparison, the STL slider and video playback offline."""
import os,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.environ['MOJULO_CHROMIUM'],args=['--disable-dev-shm-usage'])
    for width in [1260,390]:
        p=b.new_page(viewport=dict(width=width,height=870),offline=True)
        p.set_default_timeout(14000)
        errors=[]
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.goto(Path(sys.argv[1]).resolve().as_uri())
        for i in range(5):
            p.locator('nav button').nth(i).click()
            if i<3:
                for btn in p.locator('#controls button').all():
                    btn.click()
                    p.locator('figure img').evaluate('a=>a.decode()')
                    assert p.locator('figure img').evaluate('a=>a.naturalWidth>=700')
            elif i==3:
                p.locator('input').fill('210')
                assert '−105' in p.locator('output').inner_text().replace('-','−')
                assert p.locator('#gear1').get_attribute('transform')=='rotate(105 54 0)'
            else:
                print('video',p.evaluate("document.querySelector('video')?.canPlayType('video/mp4; codecs=\"avc1.42E01E\"')"),flush=True)
                p.wait_for_function("document.querySelector('video').currentTime>0.1||!!document.querySelector('video').error")
                assert p.locator('video').evaluate('v=>v.currentTime>0 || !!v.poster')
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
            if len(sys.argv)>2 and i in (0,3,4):p.screenshot(path=Path(sys.argv[2])/f'qa-{width}-{i}.png')
        assert not errors
        print('passed',width)
        p.close()
    b.close()
