"""Verify each published comparison against actual player inputs."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import json,os,sys
with sync_playwright() as pw:
    flags=['--disable-dev-shm-usage','--disable-accelerated-2d-canvas','--disable-gpu','--disable-background-networking']
    if os.environ.get('SERIAL_BROWSER'):flags+=['--no-zygote','--single-process']
    b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'),args=flags)
    try:
        q=b.new_page(offline=True,viewport={'width':1080,'height':815})
        errors=[]
        q.on('pageerror',lambda e:errors.append(str(e)[:190]))
        q.set_default_timeout(5000)
        q.goto(Path(sys.argv[1]).resolve().as_uri())
        assert not errors,errors
        if os.getenv('SHOT'):q.screenshot(path=os.getenv('SHOT'))
        for i in range(4):
            q.locator('.tabs button').nth(i).click()
            assert q.is_enabled('#arrive')==q.is_enabled('#wait')==bool(i%2)
            if i%2:
                for n in [0,1]:
                    q.select_option('#side',str(n))
                    q.click('#arrive');a=q.evaluate('[s.x,s.y,s.t,s.f]')
                    q.click('#wait');w=q.evaluate('[s.x,s.y,s.t,s.f]')
                    assert a==[5+2*n,3,3,2*n-1] and w==a[:3]+[0]
            q.click('#cliff')
            assert q.evaluate('[s.x,s.y,s.t,s.b]')==[4,3,16,-1]
            q.keyboard.press('ArrowUp')
            assert q.evaluate('[s.x,s.y,s.u]')==[4,3,-1 if i<2 else 0]
            q.click('#undo');q.keyboard.press('w')
            assert q.evaluate('[s.x,s.y,s.u]')==[4,3,0]
            q.click('#undo');q.keyboard.press('ArrowLeft')
            for _ in range(3):q.keyboard.press('w')
            assert q.evaluate('s.end')=='win'
            q.click('#reset')
            assert q.evaluate('s.t')==0
        q.click('#timing summary')
        q.wait_for_function('choice===4')
        for i in range(3):
            q.select_option('#home',str(i))
            for wait in [0,1]:
                q.select_option('#first',str(wait))
                available=i>wait
                assert q.is_enabled('#land')==q.is_enabled('#stay')==available
                for side in [0,1]:
                    q.select_option('#road',str(side))
                    if available:
                        q.click('#land');a=q.evaluate('[s.x,s.y,s.t,s.f]')
                        q.click('#stay');w=q.evaluate('[s.x,s.y,s.t,s.f]')
                        assert a==[5+2*side,3,3,2*side-1] and w==a[:3]+[0]
                    q.click('#drop');assert q.evaluate('[s.t,s.b]')==[6,0]
                    q.click('#latest');assert q.evaluate('s.t')==8-i
                    q.click('#late');assert q.evaluate('s.t')==9-i
                    q.click('#rescue');assert q.evaluate('[s.end,s.u]')==['win',2*side-1]
        if os.getenv('STUDY'):q.screenshot(path=os.getenv('STUDY'))
        q.set_viewport_size({'width':390,'height':830})
        assert q.evaluate('document.documentElement.scrollWidth<=innerWidth')
        q.click('#timing summary')
        q.wait_for_function('choice===3')
        assert q.is_visible('#cliff')
        assert not errors,errors
        print(json.dumps(dict(variants=4,firstWalkPairs=[0,2,0,2],cliffDraws=[True,True,False,False],realStepWins=4,mobileWidth=390,waitMargins=[2,1,0],lateRescues=6)))
    finally:b.close()
