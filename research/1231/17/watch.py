"""Freeze the native renderer's clock for matched comparison. Keep the world clock live."""
import json, os, sys
from pathlib import Path
from PIL import Image,ImageChops
from playwright.sync_api import sync_playwright

out=Path(sys.argv[1]).resolve()
errors=[]
results={}
def snap(label):
    f=p.frames[-1]
    f.wait_for_selector("canvas")
    # Ask for a native redraw after texture decoding.
    f.evaluate("""async()=>{
      await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
      window.dispatchEvent(new Event('resize'))
      document.querySelector('canvas').dispatchEvent(new WheelEvent('wheel',{deltaY:100,bubbles:true,cancelable:true}))
      const buttons=[...document.querySelectorAll('.hud button')]
      for(const name of ['tomb','spawn'])buttons.find(b=>b.textContent===name)?.click()
      await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
    }""")
    assert f.evaluate("()=>[document.querySelector('canvas').width,document.querySelector('canvas').height]")==[840,585]
    path=out/(label+'.png')
    p.screenshot(path=str(path))
    im=Image.open(path).convert('RGB')
    assert im.getcolors(2048) is None and path.stat().st_size>150000
    print(label,im.getpixel((420,292)),flush=True)
    return im

def diff(a,b):
    r,g,b=ImageChops.difference(a,b).split()
    peak=ImageChops.lighter(ImageChops.lighter(r,g),b)
    return dict(changed=a.width*a.height-peak.histogram()[0],maxChannel=peak.getextrema()[1])

def open_page(path):
    global p
    p=browser.new_page(viewport=dict(width=840,height=585),device_scale_factor=1,offline=True)
    p.set_default_timeout(125000)
    p.on('pageerror',lambda e:(print('error',str(e)[:140],flush=True),errors.append(str(e)[:140])))
    p.on('console',lambda m:errors.append(m.text[:180]) if m.type=='error' else None)
    p.on('request',lambda r:errors.append(r.url[:80]) if r.url.startswith('http') else None)
    p.add_init_script("""window.__mojClock=500
      const get=URLSearchParams.prototype.get
      URLSearchParams.prototype.get=function(k){return k==='t'?'500':get.call(this,k)}
      document.addEventListener('DOMContentLoaded',()=>{
        const style=document.createElement('style')
        style.textContent='#wrap{width:840px!important;height:585px!important}iframe{position:fixed!important;inset:0!important;width:840px!important;height:585px!important;z-index:20000!important}'
        document.head.append(style)
      })""")
    p.goto(path.as_uri())
    if not path.stem.endswith('-stage') and path.stem!='page-6':
        p.locator('body:not(.busy) #play:not([hidden]) iframe').wait_for()

def inspect(x,y):
    f=p.frames[-1]
    f.evaluate("""()=>{window.armed=new Promise(resolve=>{
      function arm(e){if(e.data?.inspect){removeEventListener('message',arm);resolve(true)}}
      addEventListener('message',arm)})}""")
    p.evaluate("""()=>{let r=document.querySelector('[data-mode]');delete r.dataset.pixel;r.querySelector('button').click()}""")
    assert f.evaluate('window.armed')
    p.mouse.click(x+.5,y+.5)
    v=json.loads(p.locator('[data-pixel]').first.get_attribute('data-pixel'))
    print('pixel',x,y,v.get('group'),v.get('face'),flush=True)
    assert (x,y)==(v['x'],v['y'])
    return v

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ['MOJULO_CHROMIUM'],
        args=['--disable-dev-shm-usage','--num-raster-threads=1','--use-gl=angle','--use-angle=swiftshader',
              '--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-gpu-watchdog'])
    steps={}
    def frame(tag,index):
        p.wait_for_function("""i=>{
         const e=document.querySelector('body:not(.busy) section[data-motion]')
         return e&&JSON.parse(e.dataset.motion).index===i
        }""",arg=index)
        info=json.loads(p.locator('section[data-motion]').get_attribute('data-motion'))
        steps[tag]=info
        print(tag,index,info['actors'][0]['action'],flush=True)
        return snap(tag)
    def click(name):
        p.get_by_role('button',name=name,exact=True).evaluate('b=>b.click()')
    open_page(out/'player.html')
    initial=frame('probe' if '--probe' in sys.argv else 'ready',0)
    if '--probe' in sys.argv:
        hits=[inspect(*xy) for xy in [(424,192),(415,442),(547,244)]]
        (out/'hits.json').write_text(json.dumps(hits,indent=2)+'\n')
        browser.close()
        sys.exit(0)
    click('Learn signals from Ren')
    trained=frame('coil',4)
    with p.expect_download() as download:
        p.evaluate("document.getElementById('html').click()")
    download.value.save_as(out/'saved.html')
    click('Wait one turn')
    raised=frame('raise',8)
    click('Wait one turn')
    strike=frame('strike',12)
    p.close()
    open_page(out/'saved.html')
    again=frame('reopened',4)
    click('Wait one turn')
    continued=frame('continued',8)
    p.close()
    browser.close()
    results['poses']=steps
    results['errors']=errors
    results['comparisons']={'turn':diff(initial,trained),'reopen':diff(trained,again),'next':diff(raised,continued)}
    print(results['comparisons'],flush=True)
    (out/'browser.json').write_text(json.dumps(results,indent=2)+'\n')
    assert not errors
