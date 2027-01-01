"""Offline checks against a local Chromium. The released page has no automation API."""
import argparse, json, os, tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright

def verify(file, device):
    errors, remote = [], []
    def report(e):
        errors.append(str(e)[:210])
    phone = device == 'touch'
    with sync_playwright() as pw, tempfile.TemporaryDirectory() as tmp:
        browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'),
            args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
        page=browser.new_page(offline=True, viewport={'width':390 if phone else 720,'height':780 if phone else 460},
                              has_touch=phone, is_mobile=phone)
        page.on('pageerror',report)
        page.on('request',lambda r: remote.append(r.url[:64]) if r.url.startswith(('http:','https:')) else None)
        # Drive the same rAF callbacks deterministically, even on a slow software renderer.
        page.add_init_script("window.requestAnimationFrame=f=>{window.nextFrame=f;return 1}")
        path = Path(file).resolve()
        if not phone:
            # Inspect controller state at fixed ticks in a disposable copy. Do not alter simulation or UI.
            src=path.read_text()
            path=Path(tmp)/'check.html'
            probe="window.probe={read:()=>({...game.read(),mode,orbit,yaw:game.world.camera.camYaw,eye:camera.position.toArray()}),advance:n=>{for(let i=0;i<n&&mode==='fight';i++)tick()},draw:()=>render(0)}"
            path.write_text(src.replace('</script>\n</body>',probe+';\n</script>\n</body>'))
        page.goto(path.as_uri(),wait_until='load',timeout=90000)
        assert page.evaluate("!!window.nextFrame && document.querySelector('#loading').hidden"),errors
        js=page.evaluate
        def press(key): page.keyboard.press(key)
        def run(n): js('(n)=>probe.advance(n)',n)
        def state():return js('probe.read()')
        def begin(): js("document.querySelector('#begin').click()")
        assert js("document.documentElement.scrollWidth<=innerWidth")
        def select(index):
            js('''value=>{const el=document.getElementById('encounter');el.value=value;el.dispatchEvent(new Event('change'))}''',str(index))
        assert page.locator('#encounter').input_value()=='2'
        if phone:
            # The unmodified file gets real touch events. One animation frame
            # advances 100 ms of wall time in this controlled test.
            def tap(sel):
                box=page.locator(sel).bounding_box()
                assert 0 <= box['x'] < 390 and 0 <= box['y'] < 780
                page.touchscreen.tap(box['x']+box['width']/2,box['y']+box['height']/2)
            tap('#begin')
            assert page.is_visible('#cut')
            js('()=>{for(let i=1;i<=6;i++)window.nextFrame(i*100)}')
            assert page.locator('#counter').text_content()=='Roll now'
            tap('[data-key=KeyR]')
            js('()=>{for(let i=7;i<=13;i++)window.nextFrame(i*100)}')
            assert page.locator('#counter').text_content().startswith('Counter')
            js('()=>{for(let i=14;i<=26;i++)window.nextFrame(i*100)}')
            tap('#cut')
            js('()=>{for(let i=27;i<=32;i++)window.nextFrame(i*100)}')
            hp=page.locator('#enemy').text_content()
            assert hp=='4 / 6',hp
            tap('#pause')
            assert page.locator('#title').text_content()=='Duel paused'
            tap('#begin')
            assert page.is_visible('#touch')
            stats=dict(touchCounter=hp,pauseResume=True)
        else:
            begin();page.keyboard.down('f');run(124);page.keyboard.up('f')
            spam=state()
            assert (spam['mode'],spam['enemy'],spam['frame'])==('loss',6,124) and spam['blocked']>=1,spam
            press('n');run(12);js('probe.draw()')
            assert page.locator('#counter').text_content()=='Roll now'
            press('r');run(16);js('probe.draw()')
            assert state()['evades']==1 and page.locator('#counter').text_content().startswith('Counter')
            press('Escape');freeze=state();run(15);assert state()==freeze
            press('Escape');run(2);page.keyboard.down('f');run(118);page.keyboard.up('f')
            counter=state()
            assert counter['mode']=='win' and counter['hp']==21 and counter['enemy']==0,counter
            press('n');run(30);press('r');run(6)
            assert state()['hp']==11 and state()['evades']==0
            press('n');run(60);press('r');run(24);page.keyboard.down('f');run(104);page.keyboard.up('f')
            recovery=state()
            assert recovery['mode']=='win' and recovery['hp']==11 and recovery['evades']==1,recovery
            select(0)
            begin();run(124); loss=state()
            assert (loss['mode'],loss['frame'],loss['hp'])==('loss',124,0),loss
            press('Enter'); page.keyboard.down('f');run(100);page.keyboard.up('f')
            win=state()
            assert (win['mode'],win['frame'],win['hp'],win['enemy'])==('win',53,21,0),win
            press('n');run(12);press('r');run(9)
            assert state()['rolling']
            run(45);early=state()
            press('n');run(30);press('r');run(36);late=state()
            assert [early['hp'],late['hp']]==[21,11],(early,late)
            press('n');run(2);assert state()['locked']
            press('q');run(2);assert not state()['locked']
            page.mouse.move(182,240);page.mouse.down();page.mouse.move(302,240);page.mouse.up()
            run(1);assert abs(state()['yaw'])>.1,state()
            page.keyboard.down('a');run(10);page.keyboard.up('a')
            assert abs(state()['position'][1])>.01,state()
            press('j');run(5);assert state()['position'][2]>0
            press('Escape'); stop=state();run(12);assert state()==stop and stop['mode']=='pause'
            press('Escape');run(1);assert state()['frame']==stop['frame']+1
            press('n');page.keyboard.down('s');run(80);page.keyboard.up('s');js('probe.draw()')
            rim=state()
            x,y,_=rim['position']
            assert 4.77<((x-.7)**2+y**2)**.5<=4.802,rim
            x,_,z=rim['eye']
            assert (x*x+(z+.7)**2)**.5<5.83,rim
            press('n');run(150)
            select(1)
            begin();run(150);original=state()
            assert original['mode']=='loss' and original['frame']==102,original
            stats=dict(spamLoss=spam['frame'],counterWin=counter['frame'],recoveryHP=recovery['hp'],loss=loss['frame'],win=win['frame'],earlyHP=early['hp'],lateHP=late['hp'],originalLoss=original['frame'],
                       jump=True,strafe=True,unlockOrbit=True,arenaLimit=True,pauseResume=True,restart=True)
        assert not errors and not remote,(errors,remote)
        browser.close()
        return dict(device=device,network=len(remote),**stats)

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('file')
    parser.add_argument('device',choices=['desktop','touch'])
    args=parser.parse_args()
    print(json.dumps(verify(args.file,args.device)))
