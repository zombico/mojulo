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
    if label.startswith('native') or label in ('initial','reopened','cost','close-start'):
        # The built-in frozen still draws once before PNG maps finish decoding.
        # Ask the native preset buttons for a fresh spawn draw with those maps.
        target=p.frames[-1]
        target.evaluate("""()=>{window.dispatchEvent(new Event('resize'))
          const buttons=[...document.querySelectorAll('.hud button')]
          for(const name of ['tomb','spawn'])buttons.find(b=>b.textContent===name).click()}""")
        assert target.evaluate("()=>[document.querySelector('canvas').width,document.querySelector('canvas').height]")==[840,585]
        if '--second-view' in sys.argv:
            target.get_by_role('button',name='tomb',exact=True).evaluate('b=>b.click()')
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
        p.on('pageerror',lambda e:(print('error',str(e)[:120]),errors.append(str(e)[:100])))
        p.on('request',lambda r:errors.append(r.url[:80]) if r.url.startswith('http') else None)
        # Select the native emitter's frozen-time mode for both paths. Match its desktop viewport.
        p.add_init_script("""window.__mojClock=500
        window.uploads={allocations:0,submissions:0,bytes:0,draws:0,allocatedBytes:0}
        const gl=WebGL2RenderingContext.prototype
        for(const k of ['bufferData','bufferSubData','drawElements','drawArrays']){
          const run=gl[k]
          gl[k]=function(...a){
            if(k==='bufferData'){uploads.allocations++; uploads.allocatedBytes+=a[1].byteLength??a[1]}
            else if(k==='bufferSubData'){
              uploads.submissions++
              uploads.bytes+=a[4]?a[4]*a[2].BYTES_PER_ELEMENT:a[2].byteLength
            }else uploads.draws++
            return run.apply(this,a)
          }
        }
        const get=URLSearchParams.prototype.get
        URLSearchParams.prototype.get=function(k){return k==='t'?'500':get.call(this,k)}
        document.addEventListener('DOMContentLoaded',()=>{
          const style=document.createElement('style')
          style.textContent='#wrap{width:840px!important;height:585px!important}iframe{position:fixed!important;inset:0!important;width:840px!important;height:585px!important;z-index:20000!important}'
          document.head.append(style)
        })""")
    if '--cost' in sys.argv:
        costs={}
        for name in ('full','demo'):
            start()
            open_page(name)
            idle()
            snap('cost')
            p.evaluate("""()=>{const original=Response.prototype.arrayBuffer
              window.decodes=[]
              Response.prototype.arrayBuffer=async function(...args){
                const begin=performance.now(),bytes=await original.apply(this,args)
                window.decodes.push({bytes:bytes.byteLength,ms:performance.now()-begin})
                return bytes}}""")
            rows=[]
            for i in (1,2,3):
                old=p.frames[-1]
                prior=old.evaluate('window.uploads')
                t=perf_counter()
                p.evaluate("document.querySelector('section[data-mode] button:nth-child(2)').click()")
                idle()
                ready=perf_counter()
                f=p.frames[-1]
                assert (f is old)==(name=='demo')
                # Request the same two preset redraws on each path after the initial update.
                image=snap('cost')
                finished=perf_counter()
                assert diff(image,Image.open(out/f'native{i}.png').convert('RGB'))['changed']==0
                gl={k:v-(prior[k] if f is old else 0) for k,v in f.evaluate('window.uploads').items()}
                row=dict(index=i,readyMs=round((ready-t)*1000,2),captureMs=round((finished-t)*1000,2),
                         gl=gl,decode=p.evaluate('window.decodes.splice(0)'))
                print(name,row,flush=True)
                rows.append(row)
            costs[name]=rows
            browser.close()
        assert not errors,errors
        (out/'cost.json').write_text(json.dumps(costs,indent=2)+'\n')
        sys.exit()
    if '--second-view' in sys.argv:
        out=out/'close'
        out.mkdir(exist_ok=True)
        refs=[]
        for i in range(4):
            start()
            open_page('../ref'+str(i))
            refs.append(snap('native'+str(i)))
            browser.close()
        start()
        open_page('../demo')
        idle()
        frame=p.frames[-1]
        checks=[diff(snap('close-start'),refs[0])]
        for i in (1,2,3,0):
            p.evaluate("document.querySelector('section[data-mode] button:nth-child(2)').click()")
            idle()
            assert p.frames[-1] is frame
            assert frame.locator('button.on').all_inner_texts().count('tomb')==1
            checks.append(diff(snap('close-'+str(i)),refs[i]))
            print(checks[-1])
        browser.close()
        assert not errors,errors
        assert all(d['changed']==0 for d in checks)
        (out/'close.json').write_text(json.dumps(checks,indent=2)+'\n')
        sys.exit()
    refs=[]
    for i in range(4):
        label='native'+str(i)
        if '--reuse-controls' in sys.argv and (out/(label+'.png')).is_file():
            refs.append(Image.open(out/(label+'.png')).convert('RGB'))
            continue
        start()
        open_page('ref'+str(i))
        refs.append(snap(label))
        browser.close()
    start()
    open_page('demo')
    idle()
    frame=p.frames[-1]
    first=snap('initial')
    root=p.locator('section[data-mode]')
    def uploads():
        return frame.evaluate('window.uploads')
    report={'fixedMs':500,'size':first.size,'cold':uploads(),'steps':[]}
    def observe(i,label,image,work=None):
        error=diff(image,refs[i])
        pixel=inspect(148,200)
        assert tuple(pixel['rgba'][:3])==image.getpixel((148,200))
        assert pixel['cca']['group']=='stage:wall' and pixel['light']
        record=dict(label=label,choice=i,error=error,change=diff(image,first),pixel=pixel,work=work)
        print(label,error,work,flush=True)
        report['steps'].append(record)
    observe(0,'initial',first)
    for i,label in [(1,'moved'),(0,'returned'),(2,'amber'),(3,'blue'),(0,'restored'),(3,'blueAgain')]:
        prev=uploads()
        t=perf_counter()
        p.evaluate("""i=>{const select=document.querySelector('select[aria-label="Lighting"]')
            select.selectedIndex=i
            select.dispatchEvent(new Event('change'))}""",i)
        idle()
        assert root.get_attribute('data-mode')=='relight',p.locator('#status').text_content()
        assert frame is p.frames[-1]
        ready=perf_counter()
        image=snap(label)
        captured=perf_counter()
        work=json.loads(root.get_attribute('data-work'))
        work.update(readyMs=round((ready-t)*1000,2),captureMs=round((captured-t)*1000,2))
        work['gl']={k:v-prev[k] for k,v in uploads().items()}
        assert work['gl']['allocations']==0 and work['gl']['submissions']>0
        assert work['index']==i
        observe(i,label,image,work)
    with p.expect_download(timeout=90000) as download:
        p.evaluate("document.getElementById('html').click()")
    download.value.save_as(out/'saved.html')
    p.evaluate('localStorage.clear()')
    browser.close()
    start()
    open_page('saved')
    idle()
    frame=p.frames[-1]
    saved=snap('reopened')
    observe(3,'reopened',saved)
    assert p.evaluate("mojuloFile.checkpoint.definition.recipes.Quay.manifest.lights[0].cast")== 'authored'
    assert not errors,errors
    steps=report['steps']
    assert all(s['pixel']['cca']==steps[0]['pixel']['cca'] for s in steps)
    assert all(s['pixel']['point']==steps[0]['pixel']['point'] for s in steps)
    assert steps[3]['pixel']['rgba'][0]>steps[3]['pixel']['rgba'][2]
    assert steps[4]['pixel']['rgba'][0]<steps[4]['pixel']['rgba'][2]
    assert all(s['error']['changed']==0 for s in steps)
    (out/'browser.json').write_text(json.dumps(report,indent=2)+'\n')
    browser.close()
