"""Exercise a prepared motion turn, relight, save and resume, Chromium offline."""
import json, os, sys, io, base64, hashlib
from pathlib import Path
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
    if label in ('initial','reopened','blue','next','continued'):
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
def inspect(x,y):
    f=p.frames[-1]
    f.evaluate("""()=>{window.armed=new Promise(resolve=>{
      function arm(e){if(e.data?.inspect){removeEventListener('message',arm);resolve(true)}}
      addEventListener('message',arm)})}""")
    p.evaluate("document.querySelector('[data-mode] button').click()")
    assert f.evaluate('window.armed')
    p.mouse.click(x+.5,y+.5)
    v=json.loads(p.locator('[data-pixel]').first.get_attribute('data-pixel',timeout=90000))
    print('pixel',v.get('group'),v.get('face'),flush=True)
    assert v['group'].startswith('actor:') and (x,y)==(v['x'],v['y'])
    return v
with sync_playwright() as pw:
    def start():
        global browser,ctx,p
        browser=pw.chromium.launch(executable_path=os.environ['MOJULO_CHROMIUM'],
            args=['--disable-dev-shm-usage','--num-raster-threads=1','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-gpu-watchdog'])
        ctx=browser.new_context(viewport=dict(width=840,height=585),device_scale_factor=1,offline=True)
        p=ctx.new_page()
        p.on('pageerror',lambda e:(print('error',str(e)[:120]),errors.append(str(e)[:100])))
        p.on('console',lambda m:errors.append(m.text[:150]) if m.type=='error' else None)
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
    take=json.loads((out/'motion.json').read_text())
    results={}
    def state(tick,mode):
        idle()
        el=p.locator('section[data-motion]')
        assert el.get_attribute('data-mode')==mode, p.locator('#status').inner_text()
        observed=json.loads(el.get_attribute('data-motion'))
        assert observed['index']==tick*6 and len(observed['actors'])==2
        for a,b in zip(observed['actors'],take['actors']):
            frame=b['frames'][tick*6]
            assert a['id']==b['id'] and a['ref']==b['body']['ref']
            assert a['feet']==frame['feet'] and a['at']==frame['at']
            assert a['wrists']==[frame['pose']['wrist'+s] for s in ('L','R')]
        print('turn',tick,mode,observed['bytes'],flush=True)
        return observed
    def meshes():
        # Inspect the live buffers, independently of the turn receipts.
        samples=p.frames[-1].evaluate("""()=>{
          const list=[]
          window.__mojCast.dbg.scene.traverse(o=>{
            if(!o.userData.g?.startsWith('actor:'))return
            const g=o.geometry,raw=[g.attributes.position.data.array,g.attributes.color.array]
            if(g.index)raw.push(g.index.array)
            const parts=[]
            for(const a of raw){
              let s=''
              const b=new Uint8Array(a.buffer)
              for(let i=0;i<b.length;i+=8192)s+=String.fromCharCode(...b.subarray(i,i+8192))
              parts.push(btoa(s))
            }
            list.push({id:o.userData.g,key:o.userData.key,transform:o.matrixWorld.toArray(),parts})
          })
          return list
        }""")
        assert len(samples)==4
        for row in samples:
            row['digest']=hashlib.sha256(b''.join(base64.b64decode(s) for s in row.pop('parts'))).hexdigest()
        return samples
    def click(name):
        p.get_by_role('button',name=name,exact=True).evaluate('b=>b.click()')
    if '--cold' in sys.argv:
        frames=[]
        for n in range(2):
            start()
            open_page('player')
            state(0,'initiate')
            frames.append((snap('initial'),meshes()))
            (out/'initial.png').rename(out/('cold-'+str(n)+'.png'))
            browser.close()
        assert frames[0][1]==frames[1][1] and not errors,errors
        result=diff(frames[0][0],frames[1][0])
        print('Untouched player',result)
        (out/'cold.json').write_text(json.dumps(result,indent=2)+'\n')
        sys.exit(0)
    start()
    open_page('player')
    results['first']=state(0,'initiate')
    f=p.frames[-1]
    a=snap('initial')
    results['pixel']=inspect(315,238)
    prior=f.evaluate('window.uploads')
    click('Wait one turn')
    results['step']=state(1,'motion')
    after=f.evaluate('window.uploads')
    results['stepGL']={k:v-prior[k] for k,v in after.items()}
    assert results['stepGL']['allocations']==0 and results['stepGL']['submissions']>0
    results['strideMeshes']=meshes()
    b=snap('stride')
    assert diff(a,b)['changed']>500
    p.locator('[aria-label="Lighting"]').select_option(index=3,force=True)
    results['blue']=state(1,'relight')
    assert not results['blue']['bytes'] and f==p.frames[-1]
    assert meshes()==results['strideMeshes']
    c=snap('blue')
    assert diff(b,c)['changed']>500
    with p.expect_download(timeout=90000) as download:
        p.evaluate("document.getElementById('html').click()")
    download.value.save_as(out/'saved.html')
    click('Wait one turn')
    results['next']=state(2,'motion')
    results['nextMeshes']=meshes()
    assert results['nextMeshes']!=results['strideMeshes']
    d=snap('next')
    p.evaluate('localStorage.clear()')
    browser.close()
    start()
    open_page('saved')
    results['reopened']=state(1,'initiate')
    assert meshes()==results['strideMeshes']
    results['savedError']=diff(c,snap('reopened'))
    click('Wait one turn')
    assert state(2,'motion')==results['next']
    assert meshes()==results['nextMeshes']
    results['nextError']=diff(d,snap('continued'))
    print('pixel errors',results['savedError'],results['nextError'],flush=True)
    click('Play 4 turns')
    results['four']=state(6,'motion')
    snap('six')
    (out/'browser.json').write_text(json.dumps(results,indent=2)+'\n')
    assert not errors,errors
    print('PASS actor buffers, transforms, support and continuation')
    assert results['savedError']['changed']==results['nextError']['changed']==0, 'Full scene differs'
    browser.close()
