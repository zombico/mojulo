"""Run against a freshly built village with Playwright. CHROMIUM can specify the browser."""
from contextlib import contextmanager
from pathlib import Path
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright
import os,sys,json

@contextmanager
def opened(pw,file,mode='ink',size=(948,803)):
    flags=['--disable-dev-shm-usage','--disable-accelerated-2d-canvas','--mute-audio',
           '--disable-extensions','--disable-background-networking',
           '--enable-unsafe-swiftshader' if mode=='street' else '--disable-gpu']
    if mode=='fallback':flags.append('--disable-webgl')
    if os.environ.get('SERIAL_BROWSER'):flags+=['--no-zygote','--single-process']
    b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'),args=flags)
    try:
        q=b.new_page(offline=True,accept_downloads=True,viewport=dict(width=size[0],height=size[1]))
        errors=[]
        q.on('pageerror',lambda e:errors.append(str(e)[:240]))
        q.on('console',lambda m:errors.append(m.text[:240]) if m.type=='error' else None)
        q.set_default_timeout(40000)
        q.goto(file.as_uri()+('#ink' if mode=='ink' else ''))
        q.wait_for_function('!!window.trial')
        assert not q.evaluate('trial.playing()')
        yield q
        assert not errors,errors[:3]
    finally:b.close()

def verify(pw,file):
    def snapshot():return q.evaluate('MojuloVisit.snapshot()')
    def result():return snapshot()['state']['crossing']['run']
    def advance(n):
        q.evaluate('n=>{trial.c.advance(n);trial.render()}',n)
    def download(path):
        with q.expect_download() as dl:q.click('#handoff')
        dl.value.save_as(path)
        return snapshot()
    def take(t,n=500):
        # No timer race. Hold the clock while using the same button as the player.
        q.evaluate('''([t,n])=>{
          const press=id=>document.getElementById(id).click()
          press('reset');press('go');trial.pause()
          trial.c.advance(t-trial.c.inspect().tick);trial.render()
          press('go');trial.pause();trial.c.advance(n);trial.render()
        }''',[t,n])
        return result()['phase']
    with TemporaryDirectory() as tmp:
        visit=Path(tmp)/'visit.html';heir=Path(tmp)/'heir.html'
        with opened(pw,file,size=(390,820)) as q:
            assert snapshot()['clock']==150
            q.keyboard.press('Space')
            q.wait_for_function('trial.c.inspect().tick>151')
            q.keyboard.press('Space')
            q.wait_for_function('trial.c.inspect().phase==="exposed"')
            q.click('#reset')
            q.click('summary')
            assert q.evaluate('document.documentElement.scrollWidth<=innerWidth')
            q.select_option('#brief','alternate')
            q.click('#apply')
            assert snapshot()['state']['crossing']['body']=='Runner'
            assert [take(t) for t in (257,258)]==['safe','safe']
            q.click('summary')
            q.select_option('#body','Laden')
            assert [take(t) for t in (257,258)]==['exposed','exposed']
            q.select_option('#body','Walker')
            timeline=[take(t) for t in (257,258,382,383,490,532,561,562)]
            assert timeline==['exposed','safe','safe','exposed','blocked','safe','safe','blocked']
            q.select_option('#delay','1.2')
            assert [take(t) for t in (258,293,294)]==['exposed','exposed','safe']
            q.select_option('#delay','0.6')
            assert take(284,73)=='crossing'
            q.select_option('#delay','1.2')
            mid=download(visit)
            assert mid['clock']==357 and mid['rules']['verification']==1.2
            advance(107);end=snapshot()
            assert result()['phase']=='safe'
        with opened(pw,visit) as q:
            assert q.evaluate('MojuloVisit.generation')==1 and snapshot()==mid
            q.click('summary')
            q.click('#step')
            assert snapshot()['clock']==358
            middle=download(heir)
            advance(106);assert snapshot()==end
        with opened(pw,heir,mode='fallback') as q:
            assert q.evaluate('MojuloVisit.generation')==2 and snapshot()==middle
            assert q.is_disabled('#view')
            q.click('#go')
            q.wait_for_function('!trial.playing()')
            assert snapshot()==end
        if os.environ.get('CHECK_WEBGL'):
            with opened(pw,file,mode='street',size=(874,705)) as q:
                assert q.inner_text('#view')=='Ink view' and not q.is_disabled('#view')
                advance(116)
                view=snapshot()
                q.click('#view');assert snapshot()==view
                q.click('#view');assert snapshot()==view
                assert q.evaluate("""()=>{const c=document.querySelector('canvas'), pixels=c.getContext('2d').getImageData(0,0,c.width,c.height).data
                  return new Set(pixels.filter((x,i)=>!(i%400))).size>50}""")
    return dict(village=mid['state']['village'],clock=mid['clock'],heir=middle['clock'],arrival=end['clock'],result=end['state']['crossing']['run']['phase'],
      exportedVisits=2,layoutWidth=390,realTimeKeyboard=True,webglSwitch=bool(os.environ.get('CHECK_WEBGL')),offline=True,departures=timeline)
if __name__=='__main__':
    with sync_playwright() as pw:
        for filename in sys.argv[1:]:
            print(json.dumps(verify(pw,Path(filename).resolve())),flush=True)
