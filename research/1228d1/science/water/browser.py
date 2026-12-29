"""Offline Chromium checks. Requires Playwright."""
import sys, json, subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=sys.argv[2],args=[
        '--enable-unsafe-swiftshader','--disable-gpu-watchdog','--disable-dev-shm-usage'])
    page=browser.new_page(viewport={'width':1150,'height':775})
    errors=[]
    page.on('pageerror',lambda exc:errors.append(str(exc)))
    page.on('console',lambda line:errors.append(line.text) if line.type=='error' else None)
    page.context.set_offline(True)
    page.goto(Path(sys.argv[1]).resolve().as_uri()+'#capture')
    page.wait_for_function("typeof window.shot==='function'")
    size=page.add_style_tag(content='#stage{position:fixed;inset:0;width:544px;height:340px}')
    page.evaluate("window.dispatchEvent(new Event('resize'))")

    def pixels(view,trial,light=1,high=True,time=1.2):
        return page.evaluate("""args=>{
            const result=shot(...args)
            if(result.residual_m3!==0)throw Error('balance')
            return document.querySelector('canvas').toDataURL()
        }""",[view,trial,light,high,time])
    for name,a,b,same in [
        ('spillway','Divert 20','Draw down',True),
        ('spillway','Ordinary river','Flood',False),
        ('generator','Ordinary river','Flood',True),
        ('turbine','Flood','Divert 20',False),
        ('plant','Divert 20','Draw down',False)]:
        match=pixels(name,a)==pixels(name,b)
        print(name,a,b,'identical' if match else 'different',flush=True)
        assert match==same
    for name in ['generator','turbine','penstock']:
        assert pixels(name,'Shutdown')==pixels(name,'Shutdown',time=3.6)
        assert pixels(name,'Flood')!=pixels(name,'Flood',time=3.6)
    page.evaluate("shot('dam','Divert 20')")
    def click(key):
        page.evaluate("k=>document.getElementById(k).click()",key)
    click('pin')
    page.evaluate("document.querySelector('[data-key=\"Draw down\"]').click()")
    def readings():
        return page.evaluate("['mw','end','balance'].map(k=>document.getElementById(k).textContent)")
    expected=readings()
    assert expected[:2]==['19.124','4,800 m³']
    click('swap')
    assert readings()[0]=='9.562'
    click('swap')
    for key in ['speed','light','detail','reset']:
        click(key)
        assert readings()==expected
    page.evaluate('sample(1.5,.2,1.18)')
    assert readings()==expected
    with page.expect_download() as download:
        click('save')
    pair=json.loads(download.value.path().read_text())
    result=subprocess.check_output(['node',str(Path(__file__).resolve().parent.parent/'compare.mjs'),'replay'],
                                   input=json.dumps(pair),text=True)
    assert json.loads(result)==pair
    click('edit')
    page.evaluate("""()=>{
        document.querySelectorAll('input').forEach((el,i)=>el.value=[60,0,40,80][i])
        document.querySelector('form').requestSubmit()
    }""")
    assert page.inner_text('#error') and readings()==expected
    click('cancel')
    size.evaluate('el=>el.remove()')
    page.set_viewport_size({'width':390,'height':844})
    page.wait_for_timeout(200)
    assert page.evaluate('document.body.scrollWidth<=innerWidth')
    assert not errors,errors
    print('Motion, zero flow, storage, camera, light, playback, detail, mobile width and JSON replay passed.',flush=True)
    browser.close()
