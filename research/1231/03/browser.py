"""Compare independently exported originals and a resident file, Chromium offline."""
import json, os, sys, io
from pathlib import Path
from time import perf_counter
from PIL import Image, ImageChops
from playwright.sync_api import sync_playwright

out=Path(sys.argv[1]).resolve()
errors=[]
def diff(a,b):
    r,g,b=ImageChops.difference(a,b).split()
    peak=ImageChops.lighter(ImageChops.lighter(r,g),b)
    return dict(changed=a.width*a.height-peak.histogram()[0],maxChannel=peak.getextrema()[1])
def snap(label):
    p.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r())))')
    if label in ('initial','moved','native0','native1','reopened'):
        # The built-in frozen still draws once before PNG maps finish decoding.
        # Ask the native preset buttons for a fresh spawn draw with those maps.
        target=p.frames[-1]
        target.evaluate("""()=>{window.dispatchEvent(new Event('resize'))
          const buttons=[...document.querySelectorAll('.hud button')]
          for(const name of ['tomb','spawn'])buttons.find(b=>b.textContent===name).click()}""")
        assert target.evaluate("()=>[document.querySelector('canvas').width,document.querySelector('canvas').height]")==[840,585]
    data=p.screenshot(path=str(out/(label+'.png')),timeout=90000)
    im=Image.open(io.BytesIO(data)).convert('RGB')
    assert im.size==(840,585) and im.getcolors(256) is None
    print(label,im.getpixel((420,292)),flush=True)
    return im
def open_page(name):
    p.goto((out/(name+'.html')).as_uri(),timeout=90000)
def idle():
    p.locator("body:not(.busy) #play:not([hidden]) iframe").wait_for(timeout=105000)
    assert p.frames[-1].evaluate('window.__mojClock===500')
def event(button,mode):
    before=perf_counter()
    p.evaluate("s=>document.querySelector(s).click()",button)
    idle()
    assert p.locator('[data-mode]').first.get_attribute('data-mode')==mode,p.locator('#status').text_content()
    applied=perf_counter()
    return before,applied
def inspect(x,y):
    f=p.frames[-1]
    f.evaluate("""()=>{window.armed=new Promise(resolve=>{
      function arm(e){if(e.data?.inspect){removeEventListener('message',arm);resolve(true)}}
      addEventListener('message',arm)})}""")
    p.evaluate("document.querySelector('[data-mode] button').click()")
    assert f.evaluate('window.armed')
    p.mouse.click(x+.5,y+.5)
    v=json.loads(p.locator('[data-pixel]').first.get_attribute('data-pixel',timeout=90000))
    print('pixel',v,flush=True)
    assert v['group'].startswith('stage:') and (x,y)==(v['x'],v['y'])
    return v
with sync_playwright() as pw:
    def start():
        global browser,ctx,p
        browser=pw.chromium.launch(executable_path=os.environ['MOJULO_CHROMIUM'],
            args=['--disable-dev-shm-usage','--num-raster-threads=1','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-gpu-watchdog'])
        ctx=browser.new_context(viewport=dict(width=840,height=585),device_scale_factor=1,offline=True)
        p=ctx.new_page()
        p.on('pageerror',lambda e:errors.append(str(e)[:100]))
        p.on('request',lambda r:errors.append(r.url[:80]) if r.url.startswith('http') else None)
        # Select the native emitter's frozen-time mode for both paths. Match its desktop viewport.
        p.add_init_script("""window.__mojClock=500
        const get=URLSearchParams.prototype.get
        URLSearchParams.prototype.get=function(k){return k==='t'?'500':get.call(this,k)}
        document.addEventListener('DOMContentLoaded',()=>{
          const style=document.createElement('style')
          style.textContent='#wrap{width:840px!important;height:585px!important}iframe{position:fixed!important;inset:0!important;width:840px!important;height:585px!important;z-index:20000!important}'
          document.head.append(style)
        })""")
    refs=[]
    for i in range(2):
        start()
        open_page('ref'+str(i))
        refs.append(snap('native'+str(i)))
        browser.close()
    start()
    open_page('demo')
    idle()
    first=snap('initial')
    frame=p.frames[-1]
    stats={'size':first.size,'fixedMs':500,'initial':diff(first,refs[0])}
    print(stats,flush=True)
    a=inspect(148,200)
    times={}
    def take(button,mode,name):
        start,ready=event(button,mode)
        image=snap(name)
        times[name]=[round(1000*(ready-start),1),round(1000*(perf_counter()-start),1)]
        return image
    stats['repeat']=diff(first,take('#centre','preserve','repeat'))
    stats['turn']=diff(first,take('#rotate','view','turn'))
    stats['return']=diff(first,take('#centre','view','return'))
    assert p.frames[-1] is frame
    changed=take('[data-mode] button:nth-child(2)','rebuild','moved')
    assert p.frames[-1] is not frame
    stats['lampChange']=diff(first,changed)
    stats['moved']=diff(changed,refs[1])
    b=inspect(148,200)
    # Save a copy of the byte stream before the OS download prompt.
    p.evaluate('''()=>{const make=URL.createObjectURL
        URL.createObjectURL=function(blob){if(blob.type.startsWith("text/html"))window.downloadBody=blob
          return make.call(URL,blob)}}''')
    with p.expect_download(timeout=90000) as download:
        p.evaluate("document.getElementById('html').click()")
    data=p.evaluate('()=>window.downloadBody.text()').encode()
    (out/'saved.html').write_bytes(data)
    if not download.value.failure():
        assert download.value.path().read_bytes()==data
    stats['osDownload']=download.value.failure() or 'matched blob'
    ctx.clear_cookies()
    p.evaluate('localStorage.clear()')
    open_page('saved')
    idle()
    saved=snap('reopened')
    stats['reopened']=diff(changed,saved)
    pin=p.evaluate('mojuloFile.checkpoint.definition.recipes.Quay')
    assert pin['manifest']['lights'][0]['at']==[5,4.6,2.4]
    stats.update(after=pin['digest'],beforePixel=a,afterPixel=b,clickThroughReadyAndCaptureMs=times,errors=errors)
    print(json.dumps(stats),flush=True)
    assert not errors
    assert all(stats[k]['changed']==0 for k in ('initial','repeat','return','moved','reopened'))
    assert all(stats[k]['changed']>0 for k in ('turn','lampChange'))
    assert tuple(a['rgba'][:3])==first.getpixel((148,200))
    assert tuple(b['rgba'][:3])==changed.getpixel((148,200))
    assert a['group']==b['group'] and a['point']==b['point'] and a['rgba']!=b['rgba']
    (out/'browser.json').write_text(json.dumps(stats,indent=2)+'\n')
    browser.close()
